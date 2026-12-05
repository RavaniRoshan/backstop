"""The OpenAI Agents SDK recipe, exercised offline against a mock provider.

What a buyer is promised by the recipe is behavioural, so every test here is
behavioural: a run reaches the cap, the next call is denied *before it is sent*,
the spend lands on the run's own attribution, and a sibling run keeps working.
The dispatch count comes from the mock transport — never from Backstop's own
decision — so a bug that denies and dispatches anyway cannot pass.

No network, no API key, no real provider: the SDK talks to an
``httpx.MockTransport``.
"""
from __future__ import annotations

import asyncio
import json
from typing import Any

import httpx
import pytest

from backstop import BackstopConfig
from backstop.adapters.openai_agents import (
    TESTED_AGENTS_VERSION,
    agents_version,
    chat_completions_model,
    responses_model,
    run_scope,
    set_default_api,
    set_default_client,
    wrap_client,
)
from backstop.exceptions import BudgetExceededError
from backstop.ledger import TenantBudget, get_ledger, reset_ledger

try:
    import agents  # noqa: F401
except Exception as exc:  # ImportError, or an incompatible openai pin inside the SDK
    pytest.skip(
        f"openai-agents is not importable against this openai version ({exc})",
        allow_module_level=True,
    )

CHAT_PATH = "/chat/completions"
RESPONSES_PATH = "/responses"


def _chat_text(text: str = "ok") -> dict[str, Any]:
    return {
        "id": "chatcmpl-agents-1",
        "object": "chat.completion",
        "created": 0,
        "model": "gpt-4.1-mini",
        "choices": [
            {
                "index": 0,
                "message": {"role": "assistant", "content": text},
                "finish_reason": "stop",
            }
        ],
        "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
    }


def _chat_tool_call(name: str = "ping") -> dict[str, Any]:
    return {
        "id": "chatcmpl-agents-tool",
        "object": "chat.completion",
        "created": 0,
        "model": "gpt-4.1-mini",
        "choices": [
            {
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": None,
                    "tool_calls": [
                        {
                            "id": f"call_{name}",
                            "type": "function",
                            "function": {"name": name, "arguments": "{}"},
                        }
                    ],
                },
                "finish_reason": "tool_calls",
            }
        ],
        "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
    }


def _response_text(text: str = "ok") -> dict[str, Any]:
    return {
        "id": "resp_agents_1",
        "object": "response",
        "created_at": 0,
        "status": "completed",
        "model": "gpt-4.1-mini",
        "output": [
            {
                "id": "msg_agents_1",
                "type": "message",
                "role": "assistant",
                "status": "completed",
                "content": [{"type": "output_text", "text": text, "annotations": []}],
            }
        ],
        "parallel_tool_calls": False,
        "tool_choice": "auto",
        "tools": [],
        "usage": {"input_tokens": 10, "output_tokens": 5, "total_tokens": 15},
    }


class MockProvider:
    """A provider double that counts what actually reached the wire.

    ``responses`` is consumed one per call and the last entry repeats, so a
    multi-turn run is deterministic without a model to decide anything.
    """

    def __init__(self, *responses: dict[str, Any]) -> None:
        self.responses = list(responses) or [_chat_text()]
        self.calls: list[tuple[str, dict[str, Any]]] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode())
        self.calls.append((request.url.path, body))
        if len(self.responses) > 1:
            payload = self.responses.pop(0)
        else:
            payload = self.responses[0]
        return httpx.Response(200, json=payload)

    @property
    def dispatched(self) -> int:
        return len(self.calls)

    def paths(self) -> list[str]:
        return [path for path, _ in self.calls]


def _client(provider: MockProvider) -> Any:
    from openai import AsyncOpenAI

    http_client = httpx.AsyncClient(transport=httpx.MockTransport(provider))
    return AsyncOpenAI(api_key="test-key", http_client=http_client)


def _config(**overrides: Any) -> BackstopConfig:
    return BackstopConfig(
        default_max_output_tokens=8,
        retry_max_attempts=1,
        aimd_adjustment_interval=0,
        ledger_enabled=True,
        **overrides,
    )


def _register(parent_tokens: int, **children: TenantBudget) -> None:
    ledger = get_ledger()
    parent = TenantBudget(tenant_id="workspace", limit_tokens=parent_tokens)
    for budget in children.values():
        budget.parent = parent
    ledger.register({budget.tenant_id: budget for budget in children.values()})


def _ping_tool() -> Any:
    @agents.function_tool
    def ping() -> str:
        """Answer the ping."""
        return "pong"

    return ping


@pytest.fixture(autouse=True)
def _clean_ledger():
    reset_ledger()
    yield
    reset_ledger()


async def _run(model: Any, *, max_turns: int = 6, tools: list[Any] | None = None) -> Any:
    agent = agents.Agent(
        name="research",
        instructions="Reply with the single word ok.",
        model=model,
        tools=tools or [],
    )
    return await agents.Runner.run(agent, "Say ok.", max_turns=max_turns)


def _chat_model(client: Any) -> Any:
    return chat_completions_model("gpt-4.1-mini", client)


def test_tested_version_is_pinned_and_importable() -> None:
    assert TESTED_AGENTS_VERSION == "0.26.2"
    installed = agents_version()
    assert installed == TESTED_AGENTS_VERSION, (
        f"the adapter is tested against {TESTED_AGENTS_VERSION}, this environment "
        f"has {installed}; update the pin and this test together"
    )


def test_chat_completions_run_reaches_the_provider_and_is_attributed() -> None:
    provider = MockProvider()
    wrapped = wrap_client(_client(provider), budget=1_000_000, config=_config())
    _register(1_000, run_a=TenantBudget(tenant_id="run-a", limit_tokens=1_000))

    with run_scope("run-a", tenant="run-a"):
        asyncio.run(_run(_chat_model(wrapped)))

    assert provider.dispatched == 1, provider.calls
    assert provider.paths() == ["/v1/chat/completions"]

    state = wrapped._backstop_state
    state.ledger.close()
    events = tuple(state.ledger.sink.events)
    assert events, "the ledger recorded nothing for a successful run"
    assert {event.attribution.session for event in events} == {"run-a"}


def test_a_denied_call_is_never_dispatched() -> None:
    provider = MockProvider()
    wrapped = wrap_client(_client(provider), budget=1_000_000, config=_config())
    _register(1_000, run_a=TenantBudget(tenant_id="run-a", limit_tokens=1))

    with pytest.raises(BudgetExceededError):
        with run_scope("run-a", tenant="run-a"):
            asyncio.run(_run(_chat_model(wrapped)))

    assert provider.dispatched == 0, (
        "a denied request reached the provider; the estimate must be checked "
        "before dispatch, not after"
    )


def test_the_cap_stops_a_looping_run_and_a_sibling_continues() -> None:
    # Turn 1 and 2 call the ping tool, which makes the agent loop; turn 3 would
    # be the text reply. The estimate covers the prompt *and* the tool schema,
    # so the first call costs ~107 tokens and the second ~155. A 120-token
    # allowance admits the first and cannot fit the second, so the run stops
    # after exactly one provider dispatch.
    provider = MockProvider(_chat_tool_call(), _chat_tool_call(), _chat_text())
    wrapped = wrap_client(_client(provider), budget=1_000_000, config=_config())
    _register(
        1_000,
        run_a=TenantBudget(tenant_id="run-a", limit_tokens=120),
        run_b=TenantBudget(tenant_id="run-b", limit_tokens=1_000),
    )

    with pytest.raises(BudgetExceededError):
        with run_scope("run-a", tenant="run-a"):
            asyncio.run(_run(_chat_model(wrapped), tools=[_ping_tool()]))

    denied_at = provider.dispatched
    assert denied_at == 1, (
        f"expected the cap to stop the run after one admitted call, "
        f"saw {denied_at} dispatches"
    )

    # The sibling gets its own client and provider, so a leak from run-a's
    # exhausted budget would show up as a denial here rather than as a
    # confusing response mix-up.
    sibling = MockProvider(_chat_text())
    sibling_wrapped = wrap_client(_client(sibling), budget=1_000_000, config=_config())
    with run_scope("run-b", tenant="run-b"):
        asyncio.run(_run(_chat_model(sibling_wrapped)))

    assert sibling.dispatched == 1, "a sibling run was blocked by run-a's cap"

    ledger = get_ledger()
    assert ledger.get("run-a").remaining < 120
    assert ledger.get("run-b").used > 0


def test_responses_path_is_guarded_too() -> None:
    provider = MockProvider(_response_text())
    wrapped = wrap_client(_client(provider), budget=1_000_000, config=_config())
    _register(1_000, run_r=TenantBudget(tenant_id="run-r", limit_tokens=1_000))

    with run_scope("run-r", tenant="run-r"):
        asyncio.run(_run(responses_model("gpt-4.1-mini", wrapped)))

    assert provider.paths() == ["/v1/responses"], provider.calls


def test_overlapping_runs_do_not_leak_attribution() -> None:
    provider = MockProvider()
    wrapped = wrap_client(_client(provider), budget=1_000_000, config=_config())
    _register(
        1_000_000,
        run_a=TenantBudget(tenant_id="run-a", limit_tokens=1_000),
        run_b=TenantBudget(tenant_id="run-b", limit_tokens=1_000),
    )
    model = _chat_model(wrapped)

    async def both() -> None:
        async def one(run_id: str) -> None:
            with run_scope(run_id, tenant=run_id):
                await _run(model)

        await asyncio.gather(one("run-a"), one("run-b"))

    asyncio.run(both())

    state = wrapped._backstop_state
    state.ledger.close()
    sessions = {event.attribution.session for event in state.ledger.sink.events}
    assert sessions == {"run-a", "run-b"}, (
        f"overlapping runs leaked attribution: {sessions}"
    )
    ledger = get_ledger()
    assert ledger.get("run-a").used > 0
    assert ledger.get("run-b").used > 0


def test_default_client_mounts_the_wrapped_client() -> None:
    provider = MockProvider()
    wrapped = wrap_client(_client(provider), budget=1_000_000, config=_config())
    _register(1_000, default_run=TenantBudget(tenant_id="default-run", limit_tokens=1_000))

    set_default_client(wrapped)
    set_default_api("chat_completions")
    try:
        with run_scope("default-run", tenant="default-run"):
            asyncio.run(_run(None))
    finally:
        set_default_api("responses")

    assert provider.paths() == ["/v1/chat/completions"], provider.calls


def test_run_scope_rejects_a_blank_run_id() -> None:
    with pytest.raises(ValueError):
        with run_scope("  "):
            pass
