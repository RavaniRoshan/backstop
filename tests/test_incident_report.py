"""The incident report says what happened, and says what it cannot know.

The two renderings come from one object, so they cannot disagree. The export
has no field for traffic content, so a prompt cannot leak through it. Absent
evidence is reported as absent, not as a zero.
"""
from __future__ import annotations

import pytest

from backstop.incident import (
    BROWSER_SIMULATION,
    DENIED,
    SCHEMA,
    Completeness,
    Decision,
    IncidentReport,
    Money,
    fixture_report,
)


def test_the_json_is_versioned_and_has_an_exact_shape() -> None:
    data = fixture_report().to_dict()
    assert data["schema"] == SCHEMA
    assert set(data) == {
        "schema",
        "source",
        "decisions",
        "money",
        "completeness",
        "sibling",
        "next_action",
    }
    assert set(data["source"]) == {
        "kind",
        "statement",
        "sdk_version",
        "route",
        "mode",
        "window",
        "run_id",
    }
    # An addition here is a schema change and must bump the version.
    assert set(data["decisions"][0]) == {
        "request_id",
        "outcome",
        "scope",
        "reason",
        "remaining_before",
        "remaining_unit",
        "dispatched",
        "next_action",
    }


def test_the_two_renderings_agree() -> None:
    report = fixture_report()
    markdown = report.to_markdown()
    for decision in report.to_dict()["decisions"]:
        assert decision["request_id"] in markdown
        assert decision["outcome"] in markdown
        assert decision["reason"] in markdown
    assert f"Sibling: {report.sibling}" in markdown


def test_the_output_is_deterministic() -> None:
    assert fixture_report().to_dict() == fixture_report().to_dict()
    assert fixture_report().to_markdown() == fixture_report().to_markdown()


def test_a_reader_can_identify_the_stopped_run_and_the_sibling() -> None:
    """The blind-test property: a colleague can answer the merge question."""
    markdown = fixture_report().to_markdown()
    assert "run-1/request-3" in markdown
    assert "exceeds remaining" in markdown
    assert "Sibling: healthy" in markdown
    # The denial is the only undispatched decision, and it says so.
    assert "| not observed |" not in markdown
    denied_row = next(
        line for line in markdown.splitlines() if "run-1/request-3" in line
    )
    assert "| no |" in denied_row


def test_secrets_are_masked_in_both_renderings() -> None:
    report = IncidentReport(
        kind=BROWSER_SIMULATION,
        route=None,
        mode="shadow",
        window="simulated",
        sdk_version="backstop-ai 0.8.0",
        decisions=(
            Decision(
                request_id="run-1/request-1",
                outcome=DENIED,
                scope="tenant",
                reason="key sk-abcdefghijklmnop leaked into a reason",
                next_action="rotate sk-abcdefghijklmnop before retrying",
            ),
        ),
        money=Money(),
        completeness=Completeness(attempted=1, denied=1),
        sibling="unknown",
        next_action="open an issue with this report",
    )
    rendered = report.to_markdown() + str(report.to_dict())
    assert "sk-abcdefghijklmnop" not in rendered
    assert "sk-a****" in rendered


def test_there_is_no_field_for_traffic_content() -> None:
    """The export is safe structurally: there is nowhere for a prompt to live."""
    data = fixture_report().to_dict()
    forbidden = {"prompt", "response", "messages", "url", "path", "headers", "labels"}
    assert not (forbidden & set(data))
    assert not (forbidden & set(data["source"]))


def test_missing_evidence_is_not_reported_as_zero() -> None:
    data = IncidentReport(
        kind=BROWSER_SIMULATION,
        route=None,
        mode="shadow",
        window="simulated",
        sdk_version="backstop-ai 0.8.0",
    ).to_dict()
    assert data["sibling"] == "unknown"
    assert data["money"]["measured"] is None
    markdown = IncidentReport(
        kind=BROWSER_SIMULATION,
        route=None,
        mode="shadow",
        window="simulated",
        sdk_version="backstop-ai 0.8.0",
    ).to_markdown()
    assert "Measured cost: not measured" in markdown


def test_counts_are_internally_consistent() -> None:
    counts = fixture_report().to_dict()["completeness"]
    assert counts["admitted"] + counts["denied"] == counts["attempted"]
    assert counts["measured"] + counts["unpriced"] <= counts["attempted"]


def test_an_unknown_source_kind_is_refused() -> None:
    with pytest.raises(ValueError, match="unknown source kind"):
        IncidentReport(
            kind="marketing-deck",
            route=None,
            mode="enforce",
            window="now",
            sdk_version="0.8.0",
        )


def test_an_unknown_sibling_state_is_refused() -> None:
    with pytest.raises(ValueError, match="sibling must be"):
        IncidentReport(
            kind=BROWSER_SIMULATION,
            route=None,
            mode="enforce",
            window="now",
            sdk_version="0.8.0",
            sibling="probably fine",
        )


def test_money_is_rendered_at_one_precision() -> None:
    data = fixture_report().to_dict()
    assert data["money"]["measured"] == "0.050000"
    assert data["money"]["held_estimate"] == "0.400000"
