"""A budget incident report a teammate can act on.

An engineer can run a demo; the person who has to decide whether to merge needs
the evidence. This module turns the decisions Backstop already made — the
verification proof, audit denials, ledger spend — into one object with two
renderings, JSON and Markdown, produced from the same fields so they cannot
disagree.

Three rules shape it:

* **A fixture and a real run are not the same claim.** Every report names its
  source (``browser-simulation``, ``local-sdk-fixture`` or
  ``observed-workload``). A simulation that reads like production is worse than
  no report.
* **The export is structural, not a filter.** There are no fields for prompts,
  responses, keys, URLs, paths or customer names, so there is nothing to strip:
  what is not in the schema cannot leak. Free text is masked on the way out.
* **Absent evidence stays absent.** A sibling that was not observed is
  ``unknown``, not "healthy". A call with no price is ``unpriced``, not zero.
  Money that was not measured is not reported as if it were.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from decimal import Decimal
from typing import Any

from .verify import mask_secrets

#: The report's wire identity. A reader rejects a version it does not know
#: rather than guessing at a shape that may have moved under it.
SCHEMA = "backstop.incident/v1"

#: Where the numbers came from. The first two are not evidence of production
#: behaviour, and the report says so in its own words.
BROWSER_SIMULATION = "browser-simulation"
LOCAL_SDK_FIXTURE = "local-sdk-fixture"
OBSERVED_WORKLOAD = "observed-workload"
SOURCE_KINDS = (BROWSER_SIMULATION, LOCAL_SDK_FIXTURE, OBSERVED_WORKLOAD)

ADMITTED = "admitted"
DENIED = "denied"

_SAFE_SOURCE_TEXT = {
    BROWSER_SIMULATION: (
        "Computed in the browser from the published simulation model. No "
        "Backstop process ran, and no provider was called."
    ),
    LOCAL_SDK_FIXTURE: (
        "Produced by the local SDK fixture against a mock provider. The "
        "decisions are real Backstop decisions; the provider is not."
    ),
    OBSERVED_WORKLOAD: (
        "Collected from a wrapped process that ran the workload named in the "
        "window. Read the counts as observations, not as a benchmark."
    ),
}


def _money(value: Decimal | None) -> str | None:
    """Six places, always the same shape, or ``None`` for "not measured"."""
    if value is None:
        return None
    return str(value.quantize(Decimal("0.000001")))


def _mask(text: str) -> str:
    return mask_secrets(text)


@dataclass(frozen=True)
class Decision:
    """One admission decision, with the evidence that belongs to it."""

    request_id: str
    """A pseudonymous ordinal such as ``run-7/request-3``, never a provider ID."""

    outcome: str
    scope: str
    reason: str
    remaining_before: Decimal | None = None
    remaining_unit: str = "usd"
    #: Whether the request is known to have reached the provider. ``None``
    #: means it was not independently observed, which is not the same as no.
    dispatched: bool | None = None
    next_action: str = ""


@dataclass(frozen=True)
class Money:
    """What was held, what was measured, and what is simply unknown."""

    currency: str = "USD"
    held_estimate: Decimal = Decimal("0.000000")
    measured: Decimal | None = None
    measured_source: str = "none"
    unpriced_calls: int = 0
    posted_invoice: Decimal | None = None

    def as_dict(self) -> dict[str, Any]:
        return {
            "currency": self.currency,
            "held_estimate": _money(self.held_estimate),
            "measured": _money(self.measured),
            "measured_source": self.measured_source,
            "unpriced_calls": self.unpriced_calls,
            "posted_invoice": _money(self.posted_invoice),
        }


@dataclass(frozen=True)
class Completeness:
    """How much of the picture is actually observed."""

    attempted: int = 0
    admitted: int = 0
    denied: int = 0
    measured: int = 0
    estimated: int = 0
    unpriced: int = 0
    dropped_or_unknown: int = 0

    def as_dict(self) -> dict[str, int]:
        return {
            "attempted": self.attempted,
            "admitted": self.admitted,
            "denied": self.denied,
            "measured": self.measured,
            "estimated": self.estimated,
            "unpriced": self.unpriced,
            "dropped_or_unknown": self.dropped_or_unknown,
        }


@dataclass(frozen=True)
class IncidentReport:
    """What happened to one run's budget, in a form a second person can use."""

    kind: str
    route: str | None
    mode: str
    window: str
    sdk_version: str
    decisions: tuple[Decision, ...] = ()
    money: Money = field(default_factory=Money)
    completeness: Completeness = field(default_factory=Completeness)
    #: ``healthy``, ``blocked`` or ``unknown``. Unknown is the honest default.
    sibling: str = "unknown"
    run_id: str | None = None
    next_action: str = ""

    def __post_init__(self) -> None:
        if self.kind not in SOURCE_KINDS:
            raise ValueError(
                f"unknown source kind {self.kind!r}; expected one of "
                f"{', '.join(SOURCE_KINDS)}"
            )
        if self.sibling not in ("healthy", "blocked", "unknown"):
            raise ValueError(
                f"sibling must be 'healthy', 'blocked' or 'unknown', got "
                f"{self.sibling!r}"
            )

    # -- the shared shape -------------------------------------------------

    def to_dict(self) -> dict[str, Any]:
        """The versioned JSON object. Every rendering is built from this."""
        decisions = [
            {
                "request_id": _mask(d.request_id),
                "outcome": d.outcome,
                "scope": d.scope,
                "reason": _mask(d.reason),
                "remaining_before": _money(d.remaining_before),
                "remaining_unit": d.remaining_unit,
                "dispatched": d.dispatched,
                "next_action": _mask(d.next_action),
            }
            for d in self.decisions
        ]
        return {
            "schema": SCHEMA,
            "source": {
                "kind": self.kind,
                "statement": _SAFE_SOURCE_TEXT[self.kind],
                "sdk_version": _mask(self.sdk_version),
                "route": self.route,
                "mode": self.mode,
                "window": _mask(self.window),
                "run_id": _mask(self.run_id) if self.run_id else None,
            },
            "decisions": decisions,
            "money": self.money.as_dict(),
            "completeness": self.completeness.as_dict(),
            "sibling": self.sibling,
            "next_action": _mask(self.next_action),
        }

    def to_markdown(self) -> str:
        """The same object, rendered for a pull request or an incident ticket."""
        data = self.to_dict()
        source = data["source"]
        money = data["money"]
        counts = data["completeness"]

        lines = [
            "# Budget incident report",
            "",
            f"**Source:** {source['kind']} — {source['statement']}",
            f"**SDK:** {source['sdk_version']}  ",
            f"**Route:** {source['route'] or 'not recorded'}  ",
            f"**Mode:** {source['mode']}  ",
            f"**Window:** {source['window']}",
        ]
        if source["run_id"]:
            lines.append(f"**Run:** {source['run_id']}")

        lines += ["", "## Decisions", ""]
        if data["decisions"]:
            lines.append("| Request | Outcome | Scope | Reason | Remaining before | Dispatched |")
            lines.append("| --- | --- | --- | --- | --- | --- |")
            for d in data["decisions"]:
                remaining = (
                    "unknown"
                    if d["remaining_before"] is None
                    else f"{d['remaining_before']} {d['remaining_unit']}"
                )
                dispatched = {
                    True: "yes",
                    False: "no",
                    None: "not observed",
                }[d["dispatched"]]
                lines.append(
                    f"| {d['request_id']} | {d['outcome']} | {d['scope']} | "
                    f"{d['reason']} | {remaining} | {dispatched} |"
                )
        else:
            lines.append("No decisions were recorded.")

        lines += [
            "",
            "## Money",
            "",
            f"- Held at admission: {money['held_estimate']} {money['currency']}",
            (
                f"- Measured cost: {money['measured']} {money['currency']}"
                if money["measured"] is not None
                else "- Measured cost: not measured"
            ),
            f"- Source of the measured cost: {money['measured_source']}",
            f"- Calls with no price: {money['unpriced_calls']}",
            (
                f"- Posted invoice: {money['posted_invoice']} {money['currency']}"
                if money["posted_invoice"] is not None
                else "- Posted invoice: none in this report"
            ),
            "",
            "## Completeness",
            "",
            f"- Attempted: {counts['attempted']} "
            f"(admitted {counts['admitted']}, denied {counts['denied']})",
            f"- Measured: {counts['measured']}, estimated: {counts['estimated']}, "
            f"unpriced: {counts['unpriced']}, dropped or unknown: "
            f"{counts['dropped_or_unknown']}",
            f"- Sibling: {data['sibling']}",
        ]

        if data["next_action"]:
            lines += ["", "## Next action", "", data["next_action"]]
        return "\n".join(lines) + "\n"


def fixture_report() -> IncidentReport:
    """A deterministic incident: one run stopped, a sibling left running.

    This is the shape a buyer is shown, and the shape the tests pin. It is a
    *fixture*: the report says so, and nothing in it claims a provider was
    called.
    """
    decisions = (
        Decision(
            request_id="run-1/request-1",
            outcome=ADMITTED,
            scope="agent/run",
            reason="estimate fits the run allowance",
            remaining_before=Decimal("1.000000"),
            dispatched=True,
        ),
        Decision(
            request_id="run-1/request-2",
            outcome=ADMITTED,
            scope="agent/run",
            reason="estimate fits the run allowance",
            remaining_before=Decimal("0.800000"),
            dispatched=True,
        ),
        Decision(
            request_id="run-1/request-3",
            outcome=DENIED,
            scope="agent/run",
            reason="estimate 0.200000 USD exceeds remaining 0.150000 USD",
            remaining_before=Decimal("0.150000"),
            dispatched=False,
            next_action="the application caught BudgetExceededError and queued a review",
        ),
        Decision(
            request_id="run-2/request-1",
            outcome=ADMITTED,
            scope="agent/run",
            reason="separate run, under its own allowance",
            remaining_before=Decimal("0.500000"),
            dispatched=True,
        ),
    )
    return IncidentReport(
        kind=LOCAL_SDK_FIXTURE,
        route="openai /v1/chat/completions",
        mode="enforce",
        window="fixture; not a time window",
        sdk_version="backstop-ai 0.8.0",
        decisions=decisions,
        money=Money(
            held_estimate=Decimal("0.400000"),
            measured=Decimal("0.050000"),
            measured_source="provider-reported usage, priced at the bundled catalog",
        ),
        completeness=Completeness(
            attempted=4,
            admitted=3,
            denied=1,
            measured=3,
            estimated=1,
            unpriced=0,
            dropped_or_unknown=0,
        ),
        sibling="healthy",
        run_id="run-1",
        next_action=(
            "Run `python -m backstop incident --fixture` to reproduce this "
            "report, then compare the run allowance with the tenant ceiling "
            "before changing either."
        ),
    )
