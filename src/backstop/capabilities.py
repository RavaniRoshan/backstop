"""The enforcement contract, as data.

One machine-readable statement of what a dollar ceiling actually guarantees,
where it guarantees it, and what the request has to provide for the guarantee
to hold. The docs and ``tests/test_capability_contract.py`` read this rather
than restating it, so a published claim cannot quietly outlive the code that
made it true.

Nothing here reads the price catalog or touches the network: it describes the
*contract*, not the current rates.

The headline fact, and the one most easily overstated elsewhere: a dollar
ceiling admits a request on an **estimate**, and that estimate is an upper
bound only when the request declares its own output limit. Everything a
document says about "hard" or "strict" budgets has to reduce to that, or to a
mechanism listed here.
"""
from __future__ import annotations

from dataclasses import dataclass

#: The Python versions ``.github/workflows/ci.yml`` runs the suite on.
TESTED_PYTHON: tuple[str, ...] = ("3.10", "3.11", "3.12", "3.13")

#: The optional extras the ``extras`` CI job installs and exercises. Anything
#: outside this set has no CI execution and must not be described as tested.
CI_EXECUTED_EXTRAS: frozenset[str] = frozenset(
    {"redis", "otel", "fastapi", "tokenizers"}
)

#: Whether the TypeScript package's own ``npm test`` runs in CI.
TYPESCRIPT_TESTED_IN_CI: bool = True

#: Admission modes a route can declare.
ESTIMATE = "estimate"
STRICT = "strict"


@dataclass(frozen=True)
class Sdk:
    """A client the wrapper supports, and where that support is proven."""

    provider: str
    package: str
    client: str
    tested_range: str
    ci_pins: tuple[str, ...]


@dataclass(frozen=True)
class Scope:
    """A level at which a budget is enforced, and where that state lives."""

    name: str
    unit: str
    state: str


@dataclass(frozen=True)
class Route:
    """One provider endpoint, and the contract that applies to it."""

    provider: str
    endpoint: str
    admission: str
    #: The request fields that make the estimate an upper bound. Empty means
    #: the estimate is never an upper bound on this route.
    bounded_by: tuple[str, ...]
    notes: str = ""


SCOPES: tuple[Scope, ...] = (
    Scope("agent / run", "tokens", "local"),
    Scope("tenant", "tokens and dollars", "local"),
    Scope("parent / child", "tokens, most-restrictive-wins", "local"),
    Scope("shared backend", "tokens and dollars", "shared (Redis)"),
)

SDKS: tuple[Sdk, ...] = (
    Sdk("openai", "openai", "openai.OpenAI", ">=2.37,<4", ("2.37.0", "3.14.0")),
    Sdk(
        "openai",
        "openai",
        "openai.AsyncOpenAI",
        ">=2.37,<4",
        ("2.37.0", "3.14.0"),
    ),
    Sdk(
        "anthropic",
        "anthropic",
        "anthropic.Anthropic",
        ">=0.98,<2",
        ("0.99.0", "1.6.0"),
    ),
    Sdk(
        "anthropic",
        "anthropic",
        "anthropic.AsyncAnthropic",
        ">=0.98,<2",
        ("0.99.0", "1.6.0"),
    ),
)

ROUTES: tuple[Route, ...] = (
    Route(
        provider="openai",
        endpoint="/v1/chat/completions",
        admission=ESTIMATE,
        bounded_by=("max_tokens", "max_completion_tokens"),
        notes=(
            "Admission prices the estimated input and output split. The "
            "estimate is an upper bound only with a declared output limit; "
            "actual cost may differ either way, and observed spend is "
            "recorded unclamped."
        ),
    ),
    Route(
        provider="openai",
        endpoint="/v1/responses",
        admission=ESTIMATE,
        bounded_by=("max_output_tokens",),
        notes=(
            "Same estimate-based admission as chat; the output limit is the "
            "Responses-shaped field."
        ),
    ),
    Route(
        provider="anthropic",
        endpoint="/v1/messages",
        admission=ESTIMATE,
        bounded_by=("max_tokens",),
        notes="Same estimate-based admission, with Anthropic's field name.",
    ),
)


def route(provider: str, endpoint: str) -> Route | None:
    """The contract for one route, or ``None`` when it is not claimed."""
    for candidate in ROUTES:
        if candidate.provider == provider and candidate.endpoint == endpoint:
            return candidate
    return None


def admission_is_bounded(provider: str, endpoint: str, body: object) -> bool:
    """Whether the estimate for this request is an upper bound.

    True when the request declares a field the route names. This mirrors
    :func:`backstop.extract.declared_output_tokens` and exists so the docs and
    tests can ask the question without importing the text estimator.
    """
    declared = route(provider, endpoint)
    if declared is None or not declared.bounded_by:
        return False
    if not isinstance(body, dict):
        return False
    for field in declared.bounded_by:
        value = body.get(field)
        if isinstance(value, int) and value >= 0:
            return True
    return False
