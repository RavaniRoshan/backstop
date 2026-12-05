from __future__ import annotations

import time
from typing import TYPE_CHECKING, Any, Callable

from ._httpcompat import _HttpCompat, compat_for
from .ledger import ReservationTicket as LedgerReservation

if TYPE_CHECKING:
    from ._httpcompat import _HttpCompat
    from .budget import Reservation
    from .extract import TokenUsage
    from .state import BackstopState
    # httpx is imported conditionally below to avoid runtime dependency on httpx2 vs httpx
    # The actual response type is ensured via _ensure_response_family at runtime.


#: How much of a stream this module will hold to parse the final usage block.
#: Usage arrives in the last chunk, but a stream that never ends would otherwise
#: grow the process heap for as long as it runs: a byte cap turns an unbounded
#: capture into one labelled as ``partial``. One mebibyte is far more than any
#: provider's usage footer needs and small enough to bound a long response.
CAPTURE_LIMIT = 1 << 20

#: The one-word status every terminal record carries.
#:
#: ``complete``  the stream was exhausted and its usage block was parsed.
#: ``cancelled`` the caller closed before the stream was exhausted.
#: ``partial``   the capture cap was reached, so the footer was not seen.
#: ``missing``   the stream ended cleanly but carried no usage block at all.
STREAM_COMPLETE = "complete"
STREAM_CANCELLED = "cancelled"
STREAM_PARTIAL = "partial"
STREAM_MISSING = "missing"


def is_streaming(body: Any) -> bool:
    if isinstance(body, dict):
        return bool(body.get("stream", False))
    return False


def _extract_sse_usage(response_text: str) -> "TokenUsage | None":
    """Read the split usage out of an SSE response text.

    Delegates to :func:`backstop.extract.sse_usage` so the SSE usage-parsing
    logic lives in one place. Returns ``None`` if no usage was found; callers
    then fall back to the reservation estimate and label the terminal record so
    the fallback is visible.
    """
    from .extract import sse_usage

    return sse_usage(response_text)


def _stream_status(exhausted: bool, truncated: bool, usage: object | None) -> str:
    """The one word that says how much of the stream this record can trust.

    Usage, when it was parsed, is the strongest statement available: the
    provider sent a final count, so the stream reached the point that carries
    it. Without usage the flag falls to why it is absent — the capture cap
    (``partial``), a caller that closed early (``cancelled``), or a clean end
    that simply carried no usage block (``missing``).
    """
    if usage is not None:
        return STREAM_COMPLETE
    if truncated:
        return STREAM_PARTIAL
    if not exhausted:
        return STREAM_CANCELLED
    return STREAM_MISSING


def _int_or_zero(*values: Any) -> int | None:
    for value in values:
        if isinstance(value, int) and value >= 0:
            return value
    return None


def _ensure_response_family(response: Any, compat: _HttpCompat | None) -> None:
    selected = compat or compat_for(response)
    if not isinstance(response, selected.Response):
        raise TypeError(
            f"streaming response does not belong to the selected {selected.name} family"
        )


def _reconcile_usage(
    state: BackstopState,
    reservation: Reservation,
    tenant_budget: Any,
    actual_tokens: int | None,
    *,
    success: bool,
) -> None:
    """Commit/charge the budget to the actual streamed usage.

    Falls back to the reservation estimate only when the provider emitted no
    usage block in the stream (actual_tokens is None) and the request succeeded.
    """

    if tenant_budget is not None and isinstance(reservation, LedgerReservation):
        if success:
            tenant_budget.commit(reservation, actual_tokens if actual_tokens is not None else 0)
        else:
            tenant_budget.commit(reservation, 0)
    else:
        state.budget.reconcile(reservation, actual_tokens, success=success)


def _new_capture() -> tuple[bytearray, list[bool]]:
    """A capped byte accumulator and its truncation flag, pre-buffered content included.

    A list box rather than a dataclass because the flag is written from the
    iterator wrapper and read from the close callback, both of which close over
    one mutable cell.
    """
    return bytearray(), [False]


def _append_capture(capture: tuple[bytearray, list[bool]], chunk: bytes) -> None:
    buffer, truncated = capture
    if truncated[0]:
        return
    if len(buffer) + len(chunk) > CAPTURE_LIMIT:
        # Keep what fits and stop: a partial body cannot be parsed correctly, so
        # the cap is a privacy/DoS bound, not a parser strategy. The close
        # callback labels this record ``partial`` and falls back to the estimate.
        truncated[0] = True
        return
    buffer.extend(chunk)


def _capturing_stream(
    stream: Any,
    capture: tuple[bytearray, list[bool]],
    exhausted: list[bool],
    first_chunk_at: list[float | None],
) -> Any:
    """A byte stream that copies what passes through and notes the natural end.

    Capture lives at the stream layer, not around ``iter_raw``, because httpx
    calls ``close()`` from *inside* its own ``iter_raw`` iterator once the body
    has been drained. A wrapper around ``iter_raw`` is therefore closed before
    it can record that the iterator finished, and every cleanly ended stream
    would be labelled ``cancelled``. The stream's own iterator ends only when
    the provider stopped sending, so this wrapper knows the difference.

    The class is derived from the response's own stream type at runtime: an
    SDK may rebind httpx's base classes (see ``_httpcompat``), and ``iter_raw``
    isinstance-checks the stream against the class the module exposes.
    """
    base = type(stream)

    class _Capturing(base):  # type: ignore[misc, valid-type]
        def __init__(self, inner: Any) -> None:
            self.__dict__["_backstop_inner"] = inner

        def __iter__(self):
            for chunk in self.__dict__["_backstop_inner"]:
                if first_chunk_at[0] is None:
                    first_chunk_at[0] = time.monotonic()
                _append_capture(capture, chunk)
                yield chunk
            exhausted[0] = True

        async def __aiter__(self):
            async for chunk in self.__dict__["_backstop_inner"]:
                if first_chunk_at[0] is None:
                    first_chunk_at[0] = time.monotonic()
                _append_capture(capture, chunk)
                yield chunk
            exhausted[0] = True

        def close(self) -> None:
            self.__dict__["_backstop_inner"].close()

        async def aclose(self) -> None:
            await self.__dict__["_backstop_inner"].aclose()

        def __getattr__(self, name: str) -> Any:
            return getattr(self.__dict__["_backstop_inner"], name)

    return _Capturing(stream)


def setup_streaming(
    response: Any,
    state: BackstopState,
    reservation: Reservation,
    *,
    success: bool,
    tenant_budget: Any = None,
    created_at: float | None = None,
    settle: Callable[[object, str], None] | None = None,
) -> None:
    """Wire budget reconciliation and the terminal spend record onto a stream.

    The response body is consumed lazily by the caller (the SDK iterates the
    SSE stream). We wrap the response's byte stream so every chunk is
    accumulated up to :data:`CAPTURE_LIMIT`, and so the stream's natural end is
    known; on close the budget is reconciled against the real usage parsed from
    the accumulated bytes and ``settle`` is called once with that usage and a
    status word from :func:`_stream_status`.

    ``settle`` is the transport's link to the ledger: it writes the terminal
    :class:`~backstop.ledger.schema.SpendEvent` that supersedes the dispatch
    estimate, and it is called exactly once because ``reconciled`` guards the
    close. The callback is synchronous and must not block; the transport's
    recording path never does.
    """
    compat = compat_for(response)
    _ensure_response_family(response, compat)

    original_close = response.close
    capture = _new_capture()
    exhausted = [False]
    reconciled = False
    first_chunk_at: list[float | None] = [None]

    # If the transport already buffered the body (e.g. a mock transport that
    # materializes the SSE body up front), capture it now so reconciliation has
    # the full usage even though the consumer will use the cached fast path.
    if hasattr(response, "_content") and response._content:
        _append_capture(capture, response._content)

    response.stream = _capturing_stream(response.stream, capture, exhausted, first_chunk_at)

    def reconcile_now() -> None:
        buffer, truncated = capture
        full_text = bytes(buffer).decode("utf-8", errors="replace")
        usage = _extract_sse_usage(full_text)
        actual_tokens = None if usage is None else usage.total
        status = _stream_status(exhausted[0], truncated[0], usage)
        _reconcile_usage(
            state, reservation, tenant_budget, actual_tokens, success=success
        )
        if settle is not None:
            settle(usage, status)
        meta = getattr(response, "_backstop_meta", None)
        if meta is not None:
            meta.actual_tokens = actual_tokens
            if first_chunk_at[0] is not None and created_at is not None:
                meta.first_chunk_ms = (first_chunk_at[0] - created_at) * 1000

    def wrapped_close() -> None:
        nonlocal reconciled
        if reconciled:
            return
        reconciled = True
        try:
            reconcile_now()
        finally:
            original_close()

    response.close = wrapped_close


async def async_setup_streaming(
    response: Any,
    state: BackstopState,
    reservation: Reservation,
    *,
    success: bool,
    tenant_budget: Any = None,
    created_at: float | None = None,
    settle: Callable[[object, str], None] | None = None,
) -> None:
    """Async twin of :func:`setup_streaming`."""
    compat = compat_for(response)
    _ensure_response_family(response, compat)

    original_aclose = response.aclose
    capture = _new_capture()
    exhausted = [False]
    reconciled = False
    first_chunk_at: list[float | None] = [None]

    if hasattr(response, "_content") and response._content:
        _append_capture(capture, response._content)

    response.stream = _capturing_stream(response.stream, capture, exhausted, first_chunk_at)

    async def reconcile_now() -> None:
        buffer, truncated = capture
        full_text = bytes(buffer).decode("utf-8", errors="replace")
        usage = _extract_sse_usage(full_text)
        actual_tokens = None if usage is None else usage.total
        status = _stream_status(exhausted[0], truncated[0], usage)
        _reconcile_usage(
            state, reservation, tenant_budget, actual_tokens, success=success
        )
        if settle is not None:
            settle(usage, status)
        meta = getattr(response, "_backstop_meta", None)
        if meta is not None:
            meta.actual_tokens = actual_tokens
            if first_chunk_at[0] is not None and created_at is not None:
                meta.first_chunk_ms = (first_chunk_at[0] - created_at) * 1000

    async def wrapped_aclose() -> None:
        nonlocal reconciled
        if reconciled:
            return
        reconciled = True
        try:
            await reconcile_now()
        finally:
            await original_aclose()

    response.aclose = wrapped_aclose
