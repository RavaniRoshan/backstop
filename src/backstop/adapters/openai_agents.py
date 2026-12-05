"""OpenAI Agents SDK adapter: one wrapped client, every run bounded.

The Agents SDK calls a model through an ``AsyncOpenAI`` client you hand it. That
is the same object :meth:`backstop.Backstop.wrap` already knows how to wrap, so
this adapter is thin on purpose: it builds the three things a run needs — a
wrapped client, the model object bound to it, and a scope that labels the run —
and nothing else. All enforcement stays in the transport.

The whole integration is a four-line diff against an app that already uses the
Agents SDK::

    from backstop import BackstopConfig
    from backstop.adapters.openai_agents import chat_completions_model, run_scope, wrap_client

    client = wrap_client(AsyncOpenAI(), budget_usd=Decimal("2.00"))
    agent = Agent(name="research", model=chat_completions_model("gpt-4.1-mini", client))

    with run_scope("research-agent-42", tenant="run-42"):
        result = await Runner.run(agent, "Summarise the ticket.", max_turns=20)

A ``BudgetExceededError`` raised from inside the run arrives at the caller of
``Runner.run`` unchanged — the Agents SDK does not wrap it — so the app's normal
``try``/``except`` is the place to record the run outcome.

Version support
---------------
The SDK's model classes are private enough that a version bump can move them.
:data:`TESTED_AGENTS_VERSION` is the version this adapter is exercised against
offline in ``tests/test_openai_agents_adapter.py``; the package extra pins the
same minor line (``>=0.26.2,<0.27``). A different installed version is not
refused — the call shapes are stable across the 0.26 line — but it is not
verified either, and ``docs/compatibility.md`` says so.
"""
from __future__ import annotations

from contextlib import ExitStack, contextmanager
from typing import TYPE_CHECKING, Any, Iterator

from ..ledger import attribution, with_budget
from ..wrapper import Backstop

if TYPE_CHECKING:  # pragma: no cover - typing only, no runtime import
    from openai import AsyncOpenAI

#: The ``openai-agents`` version this adapter is tested against.
TESTED_AGENTS_VERSION = "0.26.2"

_EXTRA_HINT = (
    "the OpenAI Agents SDK adapter needs the 'openai-agents' package: "
    "pip install 'backstop-ai[agents]'"
)


def _agents() -> Any:
    """Import the Agents SDK, naming the extra when it is missing."""
    try:
        import agents
    except ImportError as exc:  # pragma: no cover - exercised only without the extra
        raise ImportError(_EXTRA_HINT) from exc
    return agents


def agents_version() -> str:
    """The installed ``openai-agents`` version, or ``None`` when absent."""
    try:
        from importlib.metadata import PackageNotFoundError, version
    except ImportError:  # pragma: no cover - Python < 3.8 spelling
        return "unknown"
    try:
        return version("openai-agents")
    except PackageNotFoundError:  # pragma: no cover - tested via monkeypatch
        return "not installed"


def wrap_client(
    client: "AsyncOpenAI",
    *,
    budget: int | None = 50_000,
    budget_usd: Any | None = None,
    config: Any | None = None,
) -> "AsyncOpenAI":
    """Wrap an ``AsyncOpenAI`` for use as the Agents SDK's model client.

    Exactly :meth:`backstop.Backstop.wrap` with the arguments a run needs; the
    adapter adds no policy of its own. Kept as a named function so the recipe
    reads as three steps rather than three imports.
    """
    return Backstop.wrap(client, budget=budget, budget_usd=budget_usd, config=config)


def chat_completions_model(model: str, client: "AsyncOpenAI", **kwargs: Any) -> Any:
    """An Agents SDK model that calls ``chat.completions.create`` on ``client``."""
    agents = _agents()
    return agents.OpenAIChatCompletionsModel(model=model, openai_client=client, **kwargs)


def responses_model(model: str, client: "AsyncOpenAI", **kwargs: Any) -> Any:
    """An Agents SDK model that calls ``responses.create`` on ``client``.

    The Responses path is what the SDK uses by default. Pass the returned model
    to ``Agent(model=...)`` to keep that default while still being guarded.
    """
    agents = _agents()
    return agents.OpenAIResponsesModel(model=model, openai_client=client, **kwargs)


def set_default_client(client: "AsyncOpenAI", *, use_for_tracing: bool = False) -> None:
    """Make ``client`` the Agents SDK default, so ``Agent()`` runs are guarded.

    ``use_for_tracing=False`` by default: the SDK would otherwise send traces to
    OpenAI's tracing endpoint through the same client, which is a second consumer
    of the wrapped transport. Guarding model calls is the contract here; tracing
    is a separate decision, and a run that wants it can ask for it.
    """
    agents = _agents()
    agents.set_default_openai_client(client, use_for_tracing=use_for_tracing)


def set_default_api(api: str) -> None:
    """Select ``"chat_completions"`` or ``"responses"`` for the SDK default model."""
    agents = _agents()
    if api not in {"chat_completions", "responses"}:
        raise ValueError(
            f"api must be 'chat_completions' or 'responses', got {api!r}"
        )
    agents.set_default_openai_api(api)


@contextmanager
def run_scope(
    run_id: str,
    *,
    tenant: str | None = None,
    **fields: str | None,
) -> Iterator[None]:
    """Label one Agents SDK run, and optionally put it under a tenant budget.

    ``run_id`` is recorded as the attribution ``session`` — the ledger's
    existing dimension for one logical unit of work — so a charge-back can group
    a run's calls. Extra keyword fields are any other
    :class:`backstop.ledger.Attribution` field (``agent``, ``customer``, ...).

    ``tenant`` additionally enters :func:`backstop.ledger.with_budget`, which
    makes the transport check that tenant's ceiling *and its parent's* before
    every covered call. Two runs under two tenant ids therefore have independent
    allowances even when they share one wrapped client and one parent budget.

    Both scopes are ``ContextVar``-based, so they follow ``asyncio`` tasks: the
    run's calls inherit the label, and a sibling task doing other work does not.
    """
    if not run_id or not run_id.strip():
        raise ValueError("run_id must be a non-blank string")
    with ExitStack() as stack:
        stack.enter_context(attribution(session=run_id, **fields))
        if tenant is not None:
            stack.enter_context(with_budget(tenant))
        yield
