from __future__ import annotations

import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from typing import Any, NamedTuple

import httpx

from .config import BackstopConfig, Priority


@dataclass(frozen=True)
class RequestMetadata:
    priority: Priority
    estimated_tokens: int
    endpoint: str
    metadata: dict[str, Any] = field(default_factory=dict)
    #: The estimate split into its parts: prompt tokens and output tokens.
    #:
    #: A *dollar* ceiling needs the split, because input and output are
    #: billed at different rates — often three or four times apart. Pricing
    #: the blended total would systematically mis-reserve: too little when
    #: the request is mostly output, too much when it is mostly input.
    estimated_input_tokens: int = 0
    estimated_output_tokens: int = 0


#: "the body was not handed over", as distinct from "the body is None",
#: which is what a non-JSON request decodes to. The two are different, and
#: conflating them means decoding the body twice.
_UNSET: Any = object()


def request_metadata(
    request: httpx.Request,
    config: BackstopConfig,
    body: Any = _UNSET,
) -> RequestMetadata:
    """The request's metadata, and its body decoded at most once.

    ``body`` may be passed in when the caller has already decoded it. The
    transport decodes the body once and needs it twice — once for the
    metadata, once for the request itself — and decoding it twice meant two
    full JSON parses per request, which cost real time on a large body.
    """
    if body is _UNSET:
        body = _json_body(request)
    endpoint = request.url.path
    input_tokens, output_tokens = estimate_token_split(body, request.content, config, endpoint)
    return RequestMetadata(
        priority=Priority.from_header(request.headers.get("X-Backstop-Priority")),
        estimated_tokens=input_tokens + output_tokens,
        endpoint=endpoint,
        estimated_input_tokens=input_tokens,
        estimated_output_tokens=output_tokens,
    )


def estimate_tokens(body: Any, raw: bytes, config: BackstopConfig, endpoint: str = "") -> int:
    """The estimated token count for a request.

    Kept as the total, so every existing caller is unaffected. The split it
    is made of is available from :func:`estimate_token_split`.
    """
    input_tokens, output_tokens = estimate_token_split(body, raw, config, endpoint)
    return input_tokens + output_tokens


def estimate_token_split(
    body: Any, raw: bytes, config: BackstopConfig, endpoint: str = ""
) -> tuple[int, int]:
    """The estimated ``(input_tokens, output_tokens)`` for a request.

    The total is the same figure :func:`estimate_tokens` has always returned;
    this is the same estimate, itemised, so a caller that prices in dollars
    can apply the input and output rates separately instead of guessing at a
    blend.

    The two parts sum to at least the total's floor. When the body is larger
    than the character count suggests — a large JSON payload, an image, a
    tool schema — the difference is charged to the input side, because
    unknown input is what the excess is.
    """
    if body is None:
        whole = max(1, int(len(raw) / (config.chars_per_token or 4.0)))
        return whole, 0

    if "/v1/messages" in endpoint and isinstance(body, Mapping):
        return _estimate_anthropic_split(body, raw, config)

    prompt_chars = _prompt_chars(body)
    output_tokens = _configured_output_tokens(body, config)
    body_floor = int(len(raw) / (config.chars_per_token or 4.0))

    model = body.get("model", "") if isinstance(body, Mapping) else ""
    if config.token_counter is not None:
        prompt_tokens = config.token_counter(str(body.get("messages", body)), model)
    elif config.auto_token_count:
        # Use tiktoken when available/recognized, else falls back to heuristic.
        prompt_tokens = count_tokens(str(body.get("messages", body)), model)
    else:
        prompt_tokens = int(prompt_chars / config.chars_per_token)

    total = max(1, prompt_tokens + output_tokens, body_floor)
    # The two parts sum to exactly ``total`` — the same figure
    # ``estimate_tokens`` has always returned — so splitting the estimate
    # cannot change what a token budget admits. The floor is input the
    # character count could not see, so it belongs on the input side.
    input_tokens = total - output_tokens
    return input_tokens, output_tokens


def _estimate_anthropic_tokens(body: dict, raw: bytes, config: BackstopConfig) -> int:
    """The total for an Anthropic ``/v1/messages`` body."""
    input_tokens, output_tokens = _estimate_anthropic_split(body, raw, config)
    return input_tokens + output_tokens


def _estimate_anthropic_split(
    body: dict, raw: bytes, config: BackstopConfig
) -> tuple[int, int]:
    messages = body.get("messages", [])
    prompt_chars = 0
    for msg in messages:
        content = msg.get("content", "")
        if isinstance(content, str):
            prompt_chars += len(content)
        elif isinstance(content, list):
            for block in content:
                if isinstance(block, dict) and block.get("type") == "text":
                    prompt_chars += len(block.get("text", ""))

    system = body.get("system")
    if isinstance(system, str):
        prompt_chars += len(system)
    elif isinstance(system, list):
        for block in system:
            if isinstance(block, dict) and block.get("type") == "text":
                prompt_chars += len(block.get("text", ""))

    # The same field set strict admission accepts, so a request cannot pass
    # a strict check on a declared limit the estimate then ignores.
    output_tokens = _configured_output_tokens(body, config)

    prompt_tokens = int(prompt_chars / config.chars_per_token)
    body_floor = int(len(raw) / config.chars_per_token)
    total = max(1, prompt_tokens + output_tokens, body_floor)
    # The two parts sum to exactly ``total``, so the split cannot change
    # what a token budget admits.
    input_tokens = total - output_tokens
    return input_tokens, output_tokens


class TokenUsage(NamedTuple):
    """What a provider reported about one response's token usage, as a split.

    The budget reconciliation only ever wanted the arithmetic total, but a ledger
    bills input and output at different rates, so it needs the parts. This is
    both: :attr:`total` is byte-for-byte what :func:`response_usage_tokens` has
    always returned for the same response, so the reconciliation number cannot
    drift when the split is read too.

    **The convention, which is not the providers'.** The two providers count
    cached tokens on opposite sides of the number they call the input, and this
    record normalises them to one meaning:

    * :attr:`input_tokens` is the **fresh** input — the tokens that were *not*
      served from a cache. It is the count a price card charges at the full
      input rate, and nothing else is.
    * :attr:`cache_read_tokens` is the count a price card charges at the
      cache-read rate, and :attr:`cache_write_tokens` the count it charges at
      the cache-write rate.
    * :attr:`total` is the sum of all four, which is the number the reservation
      was made against — so it is unchanged by this normalisation, and
      ``input_tokens + output_tokens + cache_read_tokens + cache_write_tokens``
      equals it for every body either provider sends.

    The normalisation is the whole point, because the two shapes need opposite
    arithmetic and getting either wrong moves real money. Anthropic's
    ``input_tokens`` counts fresh tokens *only* and publishes cache counts
    **in addition to** it, so the count arrives ready to bill. OpenAI's
    ``prompt_tokens`` counts **every** prompt token with the cached ones *inside*
    it, so the fresh count is the difference; reading OpenAI's number as if it
    were Anthropic's charges 400,000 cached tokens at the full input rate, and
    subtracting from Anthropic's would bill a fraction of them twice. The reader
    takes the inclusion from the *key* the number arrived under rather than from
    the field's name, because OpenAI publishes the inclusive count under two
    different names — ``prompt_tokens`` on ``/v1/chat/completions`` and
    ``input_tokens`` on ``/v1/responses`` — and an Anthropic ``input_tokens`` is
    the other convention entirely. See :func:`_split_usage`.

    :attr:`split` says whether the provider reported the parts at all. It is
    ``False`` for the aggregate-only shapes (``total_tokens`` /
    ``total_token_count`` with no input or output beside them, which
    Gemini-style responses use), and it is the flag a caller must not ignore:
    those reports carry no input/output split, so any split derived from them is
    a guess. Note it is ``True`` for a body that published *both* a split and an
    aggregate — OpenAI sends both, and the parts are a measurement. See
    :func:`backstop.transports._record_spend` for what this transport does with
    a missing one rather than inventing it.
    """

    input_tokens: int
    output_tokens: int
    cache_read_tokens: int
    cache_write_tokens: int
    total: int
    model: str | None
    split: bool
    #: The part of :attr:`cache_write_tokens` Anthropic billed at the one-hour
    #: cache TTL, when it published ``cache_creation.ephemeral_1h_input_tokens``.
    #: Zero for every other provider and for a body that did not break the
    #: write down, which are priced as five-minute writes.
    cache_write_1h_tokens: int = 0


#: The usage field names read off a provider's ``usage`` object, spelled out in
#: :func:`_split_usage` rather than tabulated here, because that function runs on
#: the request path and a table lookup plus a generator expression costs more
#: than the dict reads they replace. The shapes, for the reader: OpenAI reports
#: ``prompt_tokens``/``completion_tokens``, Anthropic reports
#: ``input_tokens``/``output_tokens``, Vertex and Gemini report
#: ``prompt_token_count``/``candidates_token_count``, and every one of them may
#: publish an aggregate ``total_tokens``/``total_token_count`` instead of a split.
#: A new shape is added in :func:`_split_usage` and nowhere else.

#: The two names OpenAI nests its cached-prompt count under, one per API, in
#: the order they are tried. Spelled out in one place for the same reason the
#: field names are: a new provider shape is added here and nowhere else.
_OPENAI_DETAIL_KEYS = ("prompt_tokens_details", "input_tokens_details")


def response_usage_tokens(response: httpx.Response) -> int | None:
    """Return the total tokens a response consumed, or ``None`` if it said nothing.

    The reconciliation number, unchanged in behaviour: a provider-reported total
    when one is present, otherwise the sum of what it did report, otherwise
    ``None``. :func:`response_usage` is the one parser behind both this and the
    ledger's split read, so a provider shape added for one is honoured by the
    other.
    """
    usage = response_usage(response)
    return None if usage is None else usage.total


def response_usage(response: httpx.Response) -> TokenUsage | None:
    """Return this response's token usage as a split, or ``None`` if it said nothing.

    Reads the JSON body when there is one and falls back to the last ``data:``
    chunk of an SSE body, exactly as :func:`response_usage_tokens` always has.
    The difference is the shape of the answer: the parts, plus the model string
    the provider itself reported, rather than one number.

    Never raises. A body that is not JSON, a ``usage`` that is not an object and
    a response that says nothing at all all read as ``None`` — the honest answer
    being "this provider reported no usage", not a fabricated zero, which is
    what a caller that treats a missing ``usage`` as ``0`` would bill.

    The control flow is deliberately the same as
    :func:`response_usage_tokens` has always been, one-for-one: read the JSON
    body, use its ``usage`` object if it has one, and otherwise fall back to the
    last ``data:`` chunk of an SSE body. Only the shape of the answer differs.
    """
    usage: Mapping[str, Any] | None = None
    model: Any = None
    try:
        payload = response.json()
        if isinstance(payload, dict):
            found = payload.get("usage")
            if isinstance(found, dict):
                usage, model = found, payload.get("model")
    except Exception:
        usage = None

    if usage is not None:
        return _token_usage(usage, model)
    return sse_usage(response.text)


def sse_usage(response_text: str) -> TokenUsage | None:
    """Read the token usage out of SSE *text* — the streaming reconciliation path.

    The text-level twin of :func:`response_usage`, for the caller that has
    accumulated the stream's bytes rather than a :class:`httpx.Response`. Same
    reader, same result: the last ``data:`` chunk that carried a ``usage``
    block, parsed from the bottom up because usage is the last thing a provider
    sends before ``[DONE]``. ``None`` when the stream carried no usage.

    ``model`` is reported only when the chunk carrying the usage also carries it
    at the top level. Anthropic's ``message_start`` chunk names the model
    instead, in a nested ``message`` object, and this deliberately does not go
    looking for it: a reconciliation caller wants a sum, and a stream reader
    that hunted through every chunk for a string would be doing provider-shape
    work on the consume path for a value the request already carried.
    """
    if "data:" not in response_text:
        return None

    lines = response_text.strip().split("\n")
    for line in reversed(lines):
        line = line.strip()
        if not line or line == "data: [DONE]":
            continue
        if line.startswith("data: "):
            try:
                data = json.loads(line[6:])
            except json.JSONDecodeError:
                continue
            if not isinstance(data, dict):
                continue
            usage = data.get("usage")
            if isinstance(usage, dict) and usage:
                return _token_usage(usage, data.get("model"))
    return None


def _split_usage(
    usage: Mapping[str, Any],
) -> tuple[int, int, int, int, int, int | None, bool] | None:
    """Read one provider ``usage`` object.

    Returns ``(input, output, cache_read, cache_write, cache_write_1h, total,
    split)``, or ``None`` when the object carried no usage at all — which is
    different from carrying zeros. ``cache_write_1h`` is the part of
    ``cache_write`` Anthropic billed at the one-hour cache TTL, read from
    ``usage.cache_creation.ephemeral_1h_input_tokens``; a provider that does not
    publish the breakdown (and every provider that is not Anthropic) reports
    zero, which prices as a five-minute write.

    **Cache tokens are counted in two incompatible ways and this is where they
    are reconciled.** Anthropic publishes ``cache_read_input_tokens`` and
    ``cache_creation_input_tokens`` *in addition to* ``input_tokens``, so
    ``input_tokens`` is already the fresh count and nothing is subtracted.
    OpenAI nests its cached count under ``prompt_tokens_details`` (or
    ``input_tokens_details`` on the Responses API) as a count that is a *subset*
    of the prompt count beside it, so the fresh count is the difference and the
    cached count is a component of its own. Taking the inclusion from the key
    rather than the field's name is what makes one rule cover both: OpenAI ships
    the inclusive count under two names, and Anthropic's ``input_tokens`` is the
    opposite convention under the same name OpenAI's Responses API uses.

    A cached count larger than the prompt count it claims to be part of is a body
    no provider sends. It is **not** clamped: the negative remainder is recorded
    as reported, so the split sums to what the provider said and
    :class:`~backstop.ledger.schema.SpendEvent` refuses the impossible count by
    name rather than a price card quietly charging a clamped one.

    ``total`` is the provider's own aggregate when it published one, and ``None``
    otherwise so the caller sums the parts rather than mistaking a missing total
    for a measured zero. ``split`` is ``True`` when the parts are a measurement
    rather than the zeros that stand in for an absent split. Both hold for an
    OpenAI body whether or not it published a cached count.

    The split is read even when an aggregate is present, because OpenAI publishes
    both and a ledger that billed the aggregate as if it were all input would
    under-price every response. The aggregate still wins for ``total``, which is
    the precedence :func:`response_usage_tokens` has always applied.

    The names are spelled out rather than iterated: this runs on the request path
    for every non-streaming response, and unpacking a generator into
    ``_int_or_zero`` measured half a microsecond more per call than passing the
    three ``get``s as arguments, twice.
    """
    output_tokens = _int_or_zero(
        usage.get("output_tokens"),
        usage.get("completion_tokens"),
        usage.get("completion_token_count"),
        usage.get("candidates_token_count"),
    )
    # The count that names the input. Anthropic's and OpenAI's Responses API's
    # ``input_tokens`` and OpenAI's chat ``prompt_tokens`` all live here, which is
    # why the cached count is looked up separately and its subtraction applied
    # here rather than inside the per-provider read.
    counted = _int_or_zero(usage.get("input_tokens"), usage.get("prompt_tokens"))
    # A subset only exists to be taken out of the count that contains it, so a
    # body that published no such count reports the cached tokens as they came
    # and invents no fresh input to subtract them from.
    nested_cache = _nested_cached_tokens(usage) if counted is not None else None
    if counted is None:
        # Vertex and Gemini: a prompt count with no cache detail anywhere near it.
        input_tokens = _int_or_zero(usage.get("prompt_token_count"))
    elif nested_cache is None:
        # Anthropic: ``input_tokens`` is the fresh count already.
        input_tokens = counted
    else:
        input_tokens = counted - nested_cache
    # A cache count is additive, so an unusable one is worth nothing rather than
    # fatal: a body that puts a string where a count belongs costs the cached
    # read its rate and says so by being absent, rather than failing the request
    # that carried it. The nested count has already been validated by its reader.
    cache_read = usage.get("cache_read_input_tokens")
    cache_write = usage.get("cache_creation_input_tokens")
    # Anthropic is the one provider that publishes a cache-write TTL breakdown;
    # reading it here keeps the split (and so the bill) from pricing a one-hour
    # write at the five-minute rate. The count is a subset of ``cache_write``,
    # and a body that reports more than it must not be trusted, so the reader
    # clamps the subset to the total it came from rather than letting a price
    # card charge it twice.
    cache_write_total = cache_write if type(cache_write) is int and cache_write >= 0 else 0
    cache_write_1h = _cache_write_one_hour(usage)
    if cache_write_1h > cache_write_total:
        cache_write_1h = cache_write_total
    # ``bool`` is an ``int``, and a JSON ``true`` read as a token count is a body
    # shape no provider emits. Refusing it here keeps the boolean out of a
    # SpendEvent, which refuses it by name.
    total = usage.get("total_tokens")
    if type(total) is not int or total < 0:
        total = usage.get("total_token_count")
    if type(total) is not int or total < 0:
        total = None
    if input_tokens is None and output_tokens is None:
        if total is None:
            return None
        return (0, 0, 0, 0, 0, total, False)
    return (
        input_tokens or 0,
        output_tokens or 0,
        (cache_read if type(cache_read) is int and cache_read >= 0 else 0)
        + (nested_cache or 0),
        cache_write_total,
        cache_write_1h,
        total,
        True,
    )


def _cache_write_one_hour(usage: Mapping[str, Any]) -> int:
    """Anthropic's one-hour cache-write count, or zero when it published none.

    ``usage.cache_creation`` is a TTL breakdown — ``ephemeral_5m_input_tokens``
    and ``ephemeral_1h_input_tokens`` — and only the second is a differently
    priced write (2x the input rate, against 1.25x for the five-minute one).
    A missing object, a missing key or a value that is not a non-negative
    integer all read as zero, which prices the write at the five-minute rate:
    the conservative reading for a body that did not say.
    """
    breakdown = usage.get("cache_creation")
    if not isinstance(breakdown, Mapping):
        return 0
    one_hour = breakdown.get("ephemeral_1h_input_tokens")
    if type(one_hour) is int and one_hour >= 0:
        return one_hour
    return 0


def _nested_cached_tokens(usage: Mapping[str, Any]) -> int | None:
    """OpenAI's cached-prompt count, or ``None`` when the body nests no detail.

    Two names for one number, because OpenAI's two APIs differ:
    ``/v1/chat/completions`` publishes ``usage.prompt_tokens_details`` beside
    ``prompt_tokens`` and ``/v1/responses`` publishes
    ``usage.input_tokens_details`` beside ``input_tokens``. In both the nested
    ``cached_tokens`` is a **subset** of the count beside it — the opposite of
    Anthropic's flat additive fields — which is why it is read here and never
    added to ``cache_read_input_tokens`` without the subtraction in
    :func:`_split_usage`.

    ``None`` rather than zero for a body with no detail, so the caller can tell
    "this provider published no cache count" from "it published zero cached
    tokens"; the two bill the same and mean different things to a reader.
    """
    for key in _OPENAI_DETAIL_KEYS:
        details = usage.get(key)
        if isinstance(details, Mapping):
            cached = details.get("cached_tokens")
            # ``bool`` is an ``int``; a JSON ``true`` here is not a token count.
            if type(cached) is int and cached >= 0:
                return cached
    return None


def _token_usage(usage: Mapping[str, Any], model: Any) -> TokenUsage | None:
    """Assemble a :class:`TokenUsage` from one already-read ``usage`` object."""
    split = _split_usage(usage)
    if split is None:
        return None
    input_tokens, output_tokens, cache_read, cache_write, cache_write_1h, reported_total, is_split = (
        split
    )
    if reported_total is not None:
        total = reported_total
    else:
        # The arithmetic total, as it has always been computed: the cache counts
        # are added to the fresh input, because that is what the reservation
        # covers. It is also what both providers published as their aggregate,
        # whichever side of the split they count cache on — the arithmetic total
        # is invariant across the two conventions, so nothing downstream of
        # :func:`response_usage_tokens` can tell the normalisation happened.
        total = input_tokens + output_tokens + cache_read + cache_write
    return TokenUsage(
        input_tokens,
        output_tokens,
        cache_read,
        cache_write,
        total,
        model if isinstance(model, str) and model else None,
        is_split,
        cache_write_1h,
    )


def _json_body(request: httpx.Request) -> Any:
    """The request's decoded JSON body, or ``None`` if it is not JSON.

    The content-type check comes first, and the body is only sniffed when
    the header does not say. The sniff used to be
    ``request.content.strip().startswith(...)``, and ``bytes.strip()``
    **always allocates a copy of the whole body** — so every request paid for
    a full copy of itself, of any size, to look at one byte. The scan below
    reads the first non-whitespace byte in place.
    """
    content = request.content
    if not content:
        return None
    content_type = request.headers.get("content-type", "")
    if "json" not in content_type:
        index = 0
        length = len(content)
        while index < length and content[index] in b" \t\r\n":
            index += 1
        # 0x7b is "{" and 0x5b is "[".
        if index >= length or content[index] not in (0x7B, 0x5B):
            return None
    try:
        return json.loads(content.decode("utf-8"))
    except Exception:
        return None


def _prompt_chars(value: Any) -> int:
    if value is None:
        return 0
    if isinstance(value, str):
        return len(value)
    if isinstance(value, (int, float, bool)):
        return len(str(value))
    if isinstance(value, Mapping):
        total = 0
        for key, item in value.items():
            if key in {"max_tokens", "max_output_tokens", "stream", "temperature", "top_p"}:
                continue
            if key in {"messages", "input", "prompt", "instructions", "content", "text"}:
                total += _prompt_chars(item)
            elif isinstance(item, (Mapping, Sequence)) and not isinstance(item, (str, bytes, bytearray)):
                total += _prompt_chars(item)
        return total
    if isinstance(value, Sequence) and not isinstance(value, (str, bytes, bytearray)):
        return sum(_prompt_chars(item) for item in value)
    return len(str(value))


def declared_output_tokens(body: Any) -> int | None:
    """The output cap the request itself declares, or ``None``.

    This is the field a *strict* dollar policy requires: the admission
    estimate is an upper bound only when the provider is told how many
    output tokens it may generate. ``None`` means the request did not say,
    which is a different answer from zero (a request that asked for none).
    """
    if not isinstance(body, Mapping):
        return None
    for key in ("max_output_tokens", "max_tokens", "max_completion_tokens"):
        value = body.get(key)
        if isinstance(value, int) and value >= 0:
            return value
    return None


def _configured_output_tokens(body: Any, config: BackstopConfig) -> int:
    declared = declared_output_tokens(body)
    return config.default_max_output_tokens if declared is None else declared


def count_tokens(text: str, model: str = "gpt-4o") -> int:
    try:
        import tiktoken
    except ImportError:
        return max(1, int(len(text) / 4.0))
    encoding_map = {
        "gpt-4o": "o200k_base",
        "gpt-4o-mini": "o200k_base",
        "gpt-4-turbo": "cl100k_base",
        "gpt-4": "cl100k_base",
        "gpt-3.5-turbo": "cl100k_base",
    }
    encoding_name = encoding_map.get(model, "cl100k_base")
    try:
        enc = tiktoken.get_encoding(encoding_name)
        return len(enc.encode(text))
    except Exception:
        return max(1, int(len(text) / 4.0))


def _int_or_zero(*values: Any) -> int | None:
    for value in values:
        if isinstance(value, int) and value >= 0:
            return value
    return None

