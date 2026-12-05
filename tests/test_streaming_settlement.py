"""The terminal spend record a streamed request writes when it closes.

A stream carries no usage until it ends, so the dispatch estimate and the
final count cannot be written in one record. The transport therefore writes a
provisional record at dispatch and this module's close callback writes one
terminal record that supersedes it. These tests pin that contract:

* the callback runs exactly once, even if the caller closes twice;
* it carries the parsed usage and says how much of the stream it can trust;
* a capped capture, an early close and a body without usage stay labelled
  instead of silently falling back to the estimate as if it were measured.
"""

from __future__ import annotations

import asyncio

import httpx
import pytest

from backstop import BackstopConfig
from backstop.state import BackstopState
from backstop.streaming import (
    STREAM_CANCELLED,
    STREAM_COMPLETE,
    STREAM_MISSING,
    STREAM_PARTIAL,
    async_setup_streaming,
    setup_streaming,
)

USAGE_FOOTER = (
    b'data: {"id":"3","object":"chat.completion.chunk","choices":[],'
    b'"usage":{"prompt_tokens":10,"completion_tokens":3,"total_tokens":13}}\n\n'
    b'data: [DONE]\n\n'
)

#: One byte per chunk, so every SSE line crosses a chunk boundary. A capture
#: that only tried to parse the last chunk would find nothing here.
FRAGMENTED = [bytes([b]) for b in b'data: {"choices":[{"delta":{"content":"hi"}}]}\n\n' + USAGE_FOOTER]


class _LazyByteStream(httpx.SyncByteStream):
    def __init__(self, chunks: list[bytes]) -> None:
        self._chunks = list(chunks)

    def __iter__(self):
        yield from self._chunks


class _LazyAsyncByteStream(httpx.AsyncByteStream):
    def __init__(self, chunks: list[bytes]) -> None:
        self._chunks = list(chunks)

    async def __aiter__(self):
        for chunk in self._chunks:
            yield chunk


class _Recorder:
    """Collects every ``settle(usage, status)`` the close callback makes."""

    def __init__(self) -> None:
        self.calls: list[tuple[object, str]] = []

    def __call__(self, usage: object, status: str) -> None:
        self.calls.append((usage, status))

    @property
    def status(self) -> str:
        assert len(self.calls) == 1, f"expected exactly one settlement, got {self.calls!r}"
        return self.calls[0][1]

    @property
    def tokens(self) -> int | None:
        usage = self.calls[0][0]
        return None if usage is None else usage.total


def _response(chunks: list[bytes]) -> httpx.Response:
    return httpx.Response(
        200,
        stream=_LazyByteStream(chunks),
        headers={"content-type": "text/event-stream"},
    )


def _state() -> tuple[BackstopState, object]:
    state = BackstopState.create(50_000, BackstopConfig(default_max_output_tokens=50))
    return state, state.budget.reserve(50)


def test_a_fragmented_stream_settles_complete_with_its_parsed_usage() -> None:
    state, reservation = _state()
    recorder = _Recorder()
    response = _response(FRAGMENTED)
    setup_streaming(response, state, reservation, success=True, settle=recorder)

    for _ in response.iter_lines():
        pass
    response.close()

    assert recorder.status == STREAM_COMPLETE
    assert recorder.tokens == 13
    assert state.budget.spent == 13


def test_a_second_close_does_not_settle_a_second_time() -> None:
    state, reservation = _state()
    recorder = _Recorder()
    response = _response(FRAGMENTED)
    setup_streaming(response, state, reservation, success=True, settle=recorder)

    _ = response.read()
    response.close()
    response.close()

    assert len(recorder.calls) == 1, "the terminal record must be written once"
    assert recorder.status == STREAM_COMPLETE


def test_closing_before_the_stream_ends_labels_the_record_cancelled() -> None:
    state, reservation = _state()
    recorder = _Recorder()
    response = _response(FRAGMENTED)
    setup_streaming(response, state, reservation, success=True, settle=recorder)

    for _ in response.iter_raw():
        break
    response.close()

    assert recorder.status == STREAM_CANCELLED
    assert recorder.tokens is None, "a cancelled stream has no usage to report"


def test_a_clean_end_without_a_usage_block_is_labelled_missing() -> None:
    state, reservation = _state()
    recorder = _Recorder()
    response = _response([b'data: {"choices":[{"delta":{"content":"hi"}}]}\n\n', b"data: [DONE]\n\n"])
    setup_streaming(response, state, reservation, success=True, settle=recorder)

    _ = response.read()
    response.close()

    assert recorder.status == STREAM_MISSING
    assert recorder.tokens is None


def test_hitting_the_capture_cap_labels_the_record_partial(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr("backstop.streaming.CAPTURE_LIMIT", 16)
    state, reservation = _state()
    recorder = _Recorder()
    response = _response([b"x" * 32])
    setup_streaming(response, state, reservation, success=True, settle=recorder)

    _ = response.read()
    response.close()

    assert recorder.status == STREAM_PARTIAL
    assert recorder.tokens is None


def test_the_async_close_settles_once_with_usage() -> None:
    async def go() -> tuple[int, int]:
        state, reservation = _state()
        recorder = _Recorder()
        response = httpx.Response(
            200,
            stream=_LazyAsyncByteStream(FRAGMENTED),
            headers={"content-type": "text/event-stream"},
        )
        await async_setup_streaming(response, state, reservation, success=True, settle=recorder)
        async for _ in response.aiter_lines():
            pass
        await response.aclose()
        await response.aclose()
        return len(recorder.calls), state.budget.spent

    calls, spent = asyncio.run(go())
    assert calls == 1, "the async close must settle exactly once"
    assert spent == 13


def test_the_async_close_before_the_end_labels_the_record_cancelled() -> None:
    async def go() -> str:
        state, reservation = _state()
        recorder = _Recorder()
        response = httpx.Response(
            200,
            stream=_LazyAsyncByteStream(FRAGMENTED),
            headers={"content-type": "text/event-stream"},
        )
        await async_setup_streaming(response, state, reservation, success=True, settle=recorder)
        async for _ in response.aiter_raw():
            break
        await response.aclose()
        return recorder.status

    assert asyncio.run(go()) == STREAM_CANCELLED
