"""Strict dollar admission: refuse what cannot be bounded, before dispatch.

A dollar ceiling admits a request on an *estimate*, and that estimate is an
upper bound only when the request declares its own output limit. Without one
the provider may generate far more than the estimate reserved, so the ceiling
was a guess wearing a ceiling's name.

``budget_usd_strict`` makes that difference explicit and enforceable: the
request either declares its bound or it never reaches the provider. The
dispatch counters below are deliberately independent of Backstop's own
denials — a test that counted Backstop's decision would prove nothing about
whether the request left the process.
"""
from __future__ import annotations

import asyncio
from decimal import Decimal

import httpx
import pytest

from backstop import BackstopConfig
from backstop.exceptions import (
    BackstopError,
    PriceUnavailableError,
    UnboundedRequestError,
)
from backstop.state import BackstopState
from backstop.transports import AsyncBackstopTransport, BackstopTransport

OPENAI_RESPONSE = {
    "id": "chatcmpl-strict-1",
    "object": "chat.completion",
    "model": "gpt-4o-2024-08-06",
    "usage": {"prompt_tokens": 120, "completion_tokens": 30, "total_tokens": 150},
}

#: Declares its own output bound, so the estimate is an upper bound.
BOUNDED_BODY = {
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "hello"}],
    "max_tokens": 64,
}

#: Declares no output bound: the provider may generate up to the model's max.
UNBOUNDED_BODY = {
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "hello"}],
}


class _Counter:
    """An independent record of what actually reached the provider."""

    def __init__(self) -> None:
        self.dispatched = 0

    def handler(self, request: httpx.Request) -> httpx.Response:
        self.dispatched += 1
        return httpx.Response(200, json=OPENAI_RESPONSE)


def _state(**overrides) -> BackstopState:
    config = BackstopConfig(
        budget_usd=Decimal("1.000000"),
        default_max_output_tokens=1024,
        **overrides,
    )
    return BackstopState.create(None, config)


def _post(state: BackstopState, counter: _Counter, body: dict):
    transport = BackstopTransport(state, httpx.MockTransport(counter.handler))
    with httpx.Client(transport=transport, base_url="https://api.openai.com") as client:
        return client.post("/v1/chat/completions", json=body)


def test_a_request_without_an_output_limit_is_refused_before_dispatch() -> None:
    counter = _Counter()
    with pytest.raises(UnboundedRequestError):
        _post(_state(budget_usd_strict=True), counter, UNBOUNDED_BODY)
    assert counter.dispatched == 0, "the unbounded request reached the provider"


def test_a_request_that_declares_its_output_limit_is_admitted() -> None:
    counter = _Counter()
    response = _post(_state(budget_usd_strict=True), counter, BOUNDED_BODY)
    assert response.status_code == 200
    assert counter.dispatched == 1


def test_the_default_is_estimate_admission() -> None:
    """Strict is opt-in: without it the same request is admitted as before."""
    counter = _Counter()
    response = _post(_state(), counter, UNBOUNDED_BODY)
    assert response.status_code == 200
    assert counter.dispatched == 1


def test_strict_refuses_an_unpriced_model_before_dispatch() -> None:
    counter = _Counter()
    body = {**BOUNDED_BODY, "model": "definitely-not-in-the-catalog"}
    with pytest.raises(PriceUnavailableError):
        _post(_state(budget_usd_strict=True), counter, body)
    assert counter.dispatched == 0


def test_strict_requires_a_dollar_ceiling() -> None:
    """A guarantee about a ceiling that does not exist means nothing."""
    with pytest.raises(ValueError, match="budget_usd_strict requires budget_usd"):
        BackstopConfig(budget_usd_strict=True)


def test_the_refusal_is_catchable_as_a_backstop_error() -> None:
    """A guardrail error user code can catch, not an opaque transport error."""
    counter = _Counter()
    with pytest.raises(BackstopError):
        _post(_state(budget_usd_strict=True), counter, UNBOUNDED_BODY)


def test_the_async_path_refuses_before_dispatch_too() -> None:
    counter = _Counter()
    state = _state(budget_usd_strict=True)

    async def scenario() -> None:
        transport = AsyncBackstopTransport(
            state, httpx.MockTransport(counter.handler)
        )
        async with httpx.AsyncClient(
            transport=transport, base_url="https://api.openai.com"
        ) as client:
            await client.post("/v1/chat/completions", json=UNBOUNDED_BODY)

    with pytest.raises(UnboundedRequestError):
        asyncio.run(scenario())
    assert counter.dispatched == 0
