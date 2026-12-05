"""A streamed request is charged once, not twice.

A stream writes two spend records on purpose: the estimate admission decided
on, and the terminal record that carries the provider's final usage and names
the estimate in ``settles_event_id``. Keeping both is what makes the decision
auditable. Counting both is what would double the invoice.

These tests pin the fold at each surface that totals money or requests — the
export, the reconciliation, the runaway detector and the charge-back — and the
``collapse_settlements`` helper they share.
"""

from __future__ import annotations

from dataclasses import replace

from backstop.detection.detector import DetectionConfig, RunawayDetector
from backstop.ledger import (
    Attribution,
    SpendEvent,
    build_chargeback,
    collapse_settlements,
    compute_cost,
)
from backstop.pricing_catalog import PriceCatalog

CATALOG = PriceCatalog()

ESTIMATE_ID = "a" * 32
TERMINAL_ID = "b" * 32


def _event(
    *,
    event_id: str,
    input_tokens: int,
    output_tokens: int,
    estimated: bool,
    settles_event_id: str | None = None,
    occurred_at: str = "2026-12-03T10:00:00.000000Z",
    stream_status: str | None = None,
) -> SpendEvent:
    record = SpendEvent(
        occurred_at=occurred_at,
        provider="openai",
        model="gpt-5",
        endpoint="/v1/chat/completions",
        priority="default",
        outcome="success",
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        estimated=estimated,
        attribution=Attribution(team="research", feature="agent"),
        event_id=event_id,
        settles_event_id=settles_event_id,
        stream_status=stream_status,
    )
    cost = compute_cost(record, CATALOG)
    assert cost is not None, "the built-in catalog must price the fixture model"
    return replace(record, cost=cost)


def _stream_pair() -> tuple[SpendEvent, SpendEvent]:
    """The dispatch estimate and the terminal record that supersedes it."""
    estimate = _event(event_id=ESTIMATE_ID, input_tokens=1000, output_tokens=0, estimated=True)
    terminal = _event(
        event_id=TERMINAL_ID,
        input_tokens=1000,
        output_tokens=40,
        estimated=False,
        settles_event_id=ESTIMATE_ID,
        stream_status="complete",
    )
    return estimate, terminal


def test_collapse_keeps_the_terminal_record_and_drops_the_estimate() -> None:
    estimate, terminal = _stream_pair()

    assert collapse_settlements([estimate, terminal]) == [terminal]


def test_collapse_keeps_an_unsettled_estimate() -> None:
    estimate, terminal = _stream_pair()
    orphan = _event(event_id="c" * 32, input_tokens=900, output_tokens=0, estimated=True)

    assert collapse_settlements([estimate, orphan, terminal]) == [orphan, terminal]


def test_collapse_keeps_only_the_last_of_two_settlements() -> None:
    estimate, terminal = _stream_pair()
    retried = _event(
        event_id="d" * 32,
        input_tokens=1000,
        output_tokens=45,
        estimated=False,
        settles_event_id=ESTIMATE_ID,
        stream_status="complete",
    )

    assert collapse_settlements([estimate, terminal, retried]) == [retried]


def test_collapse_passes_unrelated_events_through_in_order() -> None:
    estimate, terminal = _stream_pair()
    before = _event(event_id="e" * 32, input_tokens=5, output_tokens=1, estimated=False)
    after = _event(event_id="f" * 32, input_tokens=5, output_tokens=1, estimated=False)

    assert collapse_settlements([before, estimate, terminal, after]) == [before, terminal, after]


def test_a_chargeback_counts_a_streamed_request_once_at_its_final_cost() -> None:
    estimate, terminal = _stream_pair()

    rows = build_chargeback([estimate, terminal])
    assert len(rows) == 1
    row = rows[0]
    assert row.request_count == 1, "the estimate and its settlement are one request"
    assert row.output_tokens == 40, "the row carries the final usage, not the zero estimate"
    assert row.total_usd == terminal.cost.total_usd
    assert row.estimated_requests == 0


def test_a_chargeback_still_counts_an_unsettled_stream_as_estimated() -> None:
    estimate, _terminal = _stream_pair()

    rows = build_chargeback([estimate])
    assert len(rows) == 1
    assert rows[0].request_count == 1
    assert rows[0].estimated_requests == 1, "an unsettled stream is a floor, and says so"


def test_the_detector_measures_the_settled_request_once() -> None:
    estimate, terminal = _stream_pair()
    detector = RunawayDetector(
        DetectionConfig(enabled=True, window_size=20, min_samples=2, shadow=True)
    )

    detector.observe(estimate)
    assert detector.window_len(terminal.attribution) == 1
    detector.observe(terminal)

    assert detector.window_len(terminal.attribution) == 1, (
        "a terminal record replaces the estimate it settles instead of joining it"
    )
    features = detector.features(terminal.attribution)
    assert features is not None
    assert features.samples == 1, "the window holds the terminal record only"
    assert features.tokens_per_request == 1040, "the final usage, not the estimate"
