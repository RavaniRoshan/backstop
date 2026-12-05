"""The shared budget, against a real Redis server.

The Redis backend is the only code path where two processes settle money
through one atomic write, and until this file existed no test in the repository
talked to a server: the `redis` extra was installed in CI, but every test used
the in-memory backend, so the settlement Lua — including the hold/charge split —
was exercised nowhere. A deployment that shared a budget across replicas was
therefore running code this repository had never run.

The rules pinned here are the same rules `test_budget_usd.py` pins for the
in-memory backend, because the two backends must agree:

* a completion releases the *hold* the request took out, and records the
  measured charge separately, so a finished request holds nothing;
* a measured overrun stays visible rather than being clamped to the ceiling;
* two backends sharing a key see one ceiling, and concurrent reservations
  cannot oversubscribe it;
* a refusal against the dollar ceiling does not leave the token reservation
  behind.

A test skips when no server is reachable. `BACKSTOP_TEST_REDIS_URL` points the
suite at one (CI uses the service container); the default is a scratch database
on localhost. The skip is deliberate: a contributor without Redis should still
get a green suite, and CI runs a job that always has the server.
"""
from __future__ import annotations

import asyncio
import os
import threading
from decimal import Decimal

import httpx
import pytest

from backstop import BackstopConfig
from backstop.budget import Budget
from backstop.state import BackstopState
from backstop.state_backends import (
    RedisBudgetBackend,
    from_micro_dollars,
    to_micro_dollars,
)
from backstop.transports import AsyncBackstopTransport, BackstopTransport

REDIS_URL = os.environ.get(
    "BACKSTOP_TEST_REDIS_URL", "redis://127.0.0.1:6379/15"
)

OPENAI_BODY = {
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "hello"}],
    "max_tokens": 8,
}
# 120 input tokens at $2.50/MTok is $0.0003; 30 output at $10.00/MTok is
# $0.0003. The request costs $0.0006.
OPENAI_RESPONSE = {
    "id": "chatcmpl-redis-1",
    "object": "chat.completion",
    "model": "gpt-4o-2024-08-06",
    "usage": {"prompt_tokens": 120, "completion_tokens": 30, "total_tokens": 150},
}
#: Declares no output limit, so the estimate reserves the configured
#: ``default_max_output_tokens`` while the response reports 30.
NO_MAX_BODY = {
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "hello"}],
}


def _server():
    """A live client, or a skip that says what to install and where to point."""
    try:
        import redis
    except Exception:  # pragma: no cover - depends on the environment
        pytest.skip("the 'redis' extra is not installed (pip install backstop[redis])")
    client = redis.Redis.from_url(
        REDIS_URL, socket_connect_timeout=0.25, socket_timeout=2
    )
    try:
        client.ping()
    except Exception:  # pragma: no cover - depends on the environment
        pytest.skip(f"no Redis server at {REDIS_URL}; set BACKSTOP_TEST_REDIS_URL")
    return client


@pytest.fixture()
def shared(request):
    """A private key on a real server, removed afterwards."""
    client = _server()
    key = f"backstop:test:{request.node.name[:40]}:{os.getpid()}"
    client.delete(key)
    yield key, client
    client.delete(key)


def _backend(
    key: str,
    client,
    total_usd: Decimal | None = None,
    total: int | None = None,
) -> RedisBudgetBackend:
    return RedisBudgetBackend(
        total, total_usd=total_usd, client=client, key=key
    )


def _handler(response: dict | None = None):
    body = response if response is not None else OPENAI_RESPONSE

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=body)

    return handler


def _state(key: str, **config) -> BackstopState:
    return BackstopState.create(
        None,
        BackstopConfig(
            budget_usd=Decimal("1.000000"),
            redis_url=REDIS_URL,
            redis_key=key,
            default_max_output_tokens=1000,
            **config,
        ),
    )


def _client(state: BackstopState, handler=None) -> httpx.Client:
    transport = BackstopTransport(state, httpx.MockTransport(handler or _handler()))
    return httpx.Client(transport=transport, base_url="https://api.openai.com")


# ---------------------------------------------------------------------------
# The hold/charge split
# ---------------------------------------------------------------------------


def test_a_completion_releases_the_hold_and_records_the_charge(shared) -> None:
    """$1.00 budget, $0.20 hold, $0.05 cost: $0.95 available, nothing held."""
    key, client = shared
    backend = _backend(key, client, total_usd=Decimal("1.000000"))
    assert backend.reserve_with_usd(0, Decimal("0.200000"))
    backend.commit_with_usd(
        0, 0, Decimal("0.050000"), reserved_usd=Decimal("0.200000")
    )
    assert backend.spent_usd == Decimal("0.050000")
    assert backend.reserved_usd == Decimal("0.000000")
    remaining = backend.total_usd - backend.spent_usd - backend.reserved_usd
    assert remaining == Decimal("0.950000")
    # The stored representation is integer micro-dollars, so the arithmetic is
    # exact rather than a float that happens to print correctly.
    assert client.hget(key, "spent_usd") == b"50000"
    assert client.hget(key, "reserved_usd") in (None, b"0")


def test_interleaved_completions_each_release_their_own_hold(shared) -> None:
    """Holds settle independently, in whatever order the requests finish."""
    key, client = shared
    backend = _backend(key, client, total_usd=Decimal("1.000000"))
    assert backend.reserve_with_usd(0, Decimal("0.200000"))
    assert backend.reserve_with_usd(0, Decimal("0.100000"))
    backend.commit_with_usd(
        0, 0, Decimal("0.150000"), reserved_usd=Decimal("0.100000")
    )
    assert backend.reserved_usd == Decimal("0.200000")
    backend.commit_with_usd(
        0, 0, Decimal("0.050000"), reserved_usd=Decimal("0.200000")
    )
    assert backend.reserved_usd == Decimal("0.000000")
    assert backend.spent_usd == Decimal("0.200000")


def test_a_zero_cost_completion_still_releases_the_hold(shared) -> None:
    """Zero spend is a measurement, not a missing one, and the hold still returns."""
    key, client = shared
    backend = _backend(key, client, total_usd=Decimal("1.000000"))
    assert backend.reserve_with_usd(0, Decimal("0.200000"))
    backend.commit_with_usd(
        0, 0, Decimal("0.000000"), reserved_usd=Decimal("0.200000")
    )
    assert backend.reserved_usd == Decimal("0.000000")
    assert backend.spent_usd == Decimal("0.000000")


def test_an_overrun_is_visible_in_recorded_spend(shared) -> None:
    """A measurement is not clamped to the ceiling it overran.

    The token counter clamps — that is the documented token contract. Money
    must not: an operator reading spend needs to see the overrun, and
    ``remaining`` is what clamps, at zero.
    """
    key, client = shared
    budget = Budget(
        None,
        backend=_backend(key, client, total_usd=Decimal("0.100000")),
        total_usd=Decimal("0.100000"),
    )
    reservation = budget.reserve(0, Decimal("0.050000"))
    budget.reconcile(reservation, 0, success=True, actual_usd=Decimal("0.300000"))
    assert budget.spent_usd == Decimal("0.300000")
    assert budget.reserved_usd == Decimal("0.000000")
    assert budget.remaining_usd == Decimal("0.000000")


# ---------------------------------------------------------------------------
# One ceiling, several processes
# ---------------------------------------------------------------------------


def test_two_backends_sharing_a_key_see_one_ceiling(shared) -> None:
    """Two backend objects are two processes; the key is the thing they share."""
    key, client = shared
    first = _backend(key, client, total_usd=Decimal("1.000000"))
    second = _backend(key, client, total_usd=Decimal("1.000000"))
    assert first.reserve_with_usd(0, Decimal("0.900000"))
    assert second.reserved_usd == Decimal("0.900000")
    # $0.20 would breach the ceiling, and the second process is the one that
    # refuses — the first never sees the request.
    assert not second.reserve_with_usd(0, Decimal("0.200000"))
    assert second.reserved_usd == Decimal("0.900000")


def test_concurrent_reservations_cannot_oversubscribe_the_ceiling(shared) -> None:
    """Ten $0.10 holds fit in $1.00; the eleventh must be refused.

    Each reservation is one Lua script, so the check and the increment cannot
    interleave. Without that, threads read the same balance and all admit.
    """
    key, client = shared
    backend = _backend(key, client, total_usd=Decimal("1.000000"))
    admitted = []
    lock = threading.Lock()
    start = threading.Barrier(12)

    def worker() -> None:
        start.wait()
        got = backend.reserve_with_usd(0, Decimal("0.100000"))
        with lock:
            admitted.append(got)

    threads = [threading.Thread(target=worker) for _ in range(12)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()

    assert sum(1 for got in admitted if got) == 10
    assert backend.reserved_usd == Decimal("1.000000")


def test_a_usd_refusal_does_not_keep_the_token_reservation(shared) -> None:
    """Both ceilings are checked in one script; a refusal must undo the other.

    A request refused on money that still held tokens would shrink the token
    budget for work that never ran.
    """
    key, client = shared
    backend = _backend(key, client, total_usd=Decimal("0.100000"), total=1000)
    assert backend.reserve_with_usd(900, Decimal("0.050000"))
    assert backend.reserved == 900
    # The dollar ceiling refuses this one; the tokens it asked for must not
    # stay held.
    assert not backend.reserve_with_usd(50, Decimal("0.090000"))
    assert backend.reserved == 900
    assert backend.reserved_usd == Decimal("0.050000")


def test_a_refusal_with_no_token_hold_is_a_no_op(shared) -> None:
    """Dollar-only admission has no token hold to undo.

    Negating zero hands Redis `-0`, which Redis rejects as a non-integer, so
    this path raised ``ResponseError`` instead of returning "no". A dollar
    ceiling with no token ceiling is the common configuration.
    """
    key, client = shared
    backend = _backend(key, client, total_usd=Decimal("0.100000"), total=1000)
    assert backend.reserve_with_usd(0, Decimal("0.050000"))
    assert not backend.reserve_with_usd(0, Decimal("0.090000"))
    assert backend.reserved_usd == Decimal("0.050000")


def test_a_settlement_that_releases_nothing_does_not_crash(shared) -> None:
    """A settlement with no matching hold is a no-op, not an exception.

    The same `-0` rule applies to both counters: a commit with no reservation
    to give back must record the charge and leave the counters alone.
    """
    key, client = shared
    backend = _backend(key, client, total_usd=Decimal("1.000000"), total=1000)
    backend.commit(reserved=0, charge=0)
    backend.commit_with_usd(0, 0, Decimal("0.030000"), reserved_usd=Decimal("0"))
    assert backend.reserved == 0
    assert backend.reserved_usd == Decimal("0.000000")
    assert backend.spent_usd == Decimal("0.030000")


# ---------------------------------------------------------------------------
# The public path, with the shared backend underneath
# ---------------------------------------------------------------------------


def test_the_transport_uses_the_shared_backend(shared) -> None:
    """A guard against the test passing while quietly using memory."""
    key, _ = shared
    state = _state(key)
    assert isinstance(state.budget.backend, RedisBudgetBackend)


def test_a_completed_request_through_the_transport_leaves_nothing_reserved(
    shared,
) -> None:
    """The public path, with a hold larger than the measured cost.

    ``NO_MAX_BODY`` declares no output limit, so the estimate reserves 1000
    configured output tokens while the response reports 30.
    """
    key, _ = shared
    state = _state(key)
    with _client(state) as client:
        for _ in range(3):
            assert (
                client.post("/v1/chat/completions", json=NO_MAX_BODY).status_code
                == 200
            )
    assert state.budget.spent_usd == Decimal("0.001800")
    assert state.budget.reserved_usd == Decimal("0.000000")
    assert state.budget.remaining_usd == Decimal("1.000000") - Decimal("0.001800")


def test_a_failed_request_releases_its_hold(shared) -> None:
    """A request that never completed must not keep its estimate reserved."""

    def boom(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("provider down", request=request)

    key, _ = shared
    state = _state(key, retry_max_attempts=1)
    with _client(state, boom) as client, pytest.raises(httpx.HTTPError):
        client.post("/v1/chat/completions", json=NO_MAX_BODY)
    assert state.budget.reserved_usd == Decimal("0.000000")
    assert state.budget.spent_usd == Decimal("0.000000")


def test_the_async_path_releases_the_hold_too(shared) -> None:
    key, _ = shared
    state = _state(key)

    async def scenario() -> None:
        transport = AsyncBackstopTransport(state, httpx.MockTransport(_handler()))
        async with httpx.AsyncClient(
            transport=transport, base_url="https://api.openai.com"
        ) as client:
            for _ in range(2):
                response = await client.post("/v1/chat/completions", json=NO_MAX_BODY)
                assert response.status_code == 200

    asyncio.run(scenario())
    assert state.budget.spent_usd == Decimal("0.001200")
    assert state.budget.reserved_usd == Decimal("0.000000")


def test_the_stored_ceiling_survives_a_new_backend(shared) -> None:
    """The ceiling lives in the key, so a restarted worker inherits it.

    A process that dies takes its in-memory copy with it; the replacement must
    not start from an empty budget. The ceiling and the spend are both read
    from Redis, so a new backend that is given no ceiling still refuses a
    request that does not fit under the one already stored.
    """
    key, client = shared
    first = _backend(key, client, total_usd=Decimal("0.500000"))
    first.commit_with_usd(0, 0, Decimal("0.125000"))
    restarted = _backend(key, client)
    assert restarted.spent_usd == Decimal("0.125000")
    # $0.40 alone would fit in $0.50; spent plus reserved does not.
    assert not restarted.reserve_with_usd(0, Decimal("0.400000"))
    assert restarted.reserve_with_usd(0, Decimal("0.300000"))
    assert from_micro_dollars(to_micro_dollars(restarted.spent_usd)) == Decimal(
        "0.125000"
    )
