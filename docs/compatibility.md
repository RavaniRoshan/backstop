# Compatibility Matrix

> 0.8.0 is published (PyPI `backstop-ai`, GitHub Release `v0.8.0`). The SDK
> ranges below are the **tested** ranges from `.github/workflows/ci.yml` — not
> a claim of universal support, and not a claim that every combination is
> exercised. Wrapping an SDK outside these ranges emits a loud `UserWarning`
> naming the tested range (PLAN 1.4.1) and proceeds unverified.
> Enforcement-error propagation (`BudgetExceededError` catchable by user code,
> not `APIConnectionError`) is verified on openai 3.14.0 + anthropic 1.5.0
> (current) and openai 2.37.0 + anthropic 0.99.0 (legacy matrix) via
> `tests/test_guardrail_visibility.py`.
> See [installation limitations](install.md).

## Python

| Python | Status |
| --- | --- |
| 3.10 | Tested in CI |
| 3.11 | Tested in CI |
| 3.12 | Tested in CI |
| 3.13 | Tested in CI |

## Providers

| Provider | Client | Tested SDK range | Verified in CI | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| OpenAI | `openai.OpenAI` | `>=2.37,<4` | 2.37.0, 3.14.0, latest¹ | Supported | Sync wrap; `httpx`/`httpx2` family auto-detected per client |
| OpenAI | `openai.AsyncOpenAI` | `>=2.37,<4` | 2.37.0, 3.14.0, latest¹ | Supported | Async wrap; same family detection |
| Anthropic | `anthropic.Anthropic` | `>=0.98,<2` | 0.99.0, 1.6.0 | Supported | Optional dependency via `backstop-ai[anthropic]`; `httpx2` client on `>=1.0` |
| Anthropic | `anthropic.AsyncAnthropic` | `>=0.98,<2` | 0.99.0, 1.6.0 | Supported | Same as sync |

¹ `latest` is resolved in a single CI cross-check row (Python 3.12, `openai`
latest against `anthropic` 0.99.0), not across the full matrix. Anthropic
`latest` is **not** tracked by CI at all — the 1.5.0 and 1.6.0 figures in the
header note come from `tests/test_guardrail_visibility.py` on a developer
machine, not from the CI matrix. Treat "1.5.0 verified" as a local observation.

## Framework integrations

| Framework | Adapter | Tested version | Status |
| --- | --- | --- | --- |
| OpenAI Agents SDK | `backstop.adapters.openai_agents` | `openai-agents` 0.26.2 (`>=0.26.2,<0.27`) | Supported on the chat-completions and Responses model paths |

The Agents SDK adapter is exercised offline in
`tests/test_openai_agents_adapter.py`: the SDK talks to an `httpx.MockTransport`
provider double that counts dispatches, so the tests prove a denied call never
reached the wire without needing a key or a network. It is **not** exercised
against a live provider, and no other `openai-agents` version is tested. The
package extra is `backstop-ai[agents]`; the `test` extra used by CI includes it,
so the adapter tests run in every Python matrix row.

CI runs on **ubuntu-latest only**. The Python jobs install
`pip install -e ".[test,metrics,anthropic]"` (which now pulls `openai-agents`
through `test`); a separate `extras` job installs
`.[test,metrics,anthropic,redis,otel,fastapi,tokenizers]` and runs the whole
suite against them, and the `ts-backstop` job runs the TypeScript package's
typecheck, build and `npm test`. No other OS is exercised. See
[docs/sdk-matrix.md](sdk-matrix.md#what-ci-actually-proves) for the full list
of what CI does and does not cover.

Unsupported: SDKs below the floors (`openai<2.37`, `anthropic<0.98`) — their
request loop catches every transport exception, including Backstop's
`BudgetExceededError`, and re-raises it as `APIConnectionError`, so budget
enforcement is invisible to user code. Bisected 2026-09-18: the
propagate-as-is guard first ships in openai 2.37.0 / anthropic 0.98.0
(openai 2.36.0 / anthropic 0.97.0 lack it). Older SDKs (`openai<1.90`,
`anthropic<0.40`) additionally crash against `httpx>=0.28`, which removed
the `proxies` kwarg. Also unsupported: future majors at/above the ceilings
(`openai>=4`, `anthropic>=2` — none released as of 2026-09-18).
`Backstop.wrap()` warns on these but does not refuse; check with
`backstop verify --live` before relying on an untested version, and read
[the `doctor` caveats](sdk-matrix.md#checking-your-environment) before
trusting a `doctor` exit code.

## Dollar admission: estimate vs strict

A dollar ceiling (`budget_usd`) admits a request on an **estimate** of its
cost: the estimated input and output tokens, priced at their own rates. That
estimate is an upper bound only when the request declares its own output
limit — `max_tokens`, `max_output_tokens` or `max_completion_tokens`. Without
one, the provider may generate far more than the reservation withheld, and the
ceiling is an estimate wearing a ceiling's name.

Actual cost can differ in either direction. Recorded spend is **not** clamped
to the ceiling, so an overrun stays visible; `remaining` is what clamps at
zero. A request that is denied never dispatches, and its hold is released.

`budget_usd_strict=True` makes the difference enforceable. It refuses, before
dispatch and with `UnboundedRequestError`, any request under a dollar ceiling
that declares no output limit, and any model the price catalog cannot price
(`PriceUnavailableError`). It requires `budget_usd`. The default is `False`,
which keeps estimate-based admission.

Scopes, and where their state lives:

| Scope | Unit | State |
| --- | --- | --- |
| Agent / run | tokens | local |
| Tenant | tokens and dollars | local |
| Parent / child | tokens, most-restrictive-wins | local |
| Shared backend | tokens and dollars | shared (Redis) |

Shadow mode observes the same decisions without blocking them, so a shadowed
run can exceed the ceiling — that is what it is for. The machine-readable form
of all of this is `src/backstop/capabilities.py`; `tests/test_capability_contract.py`
fails when it disagrees with `.github/workflows/ci.yml`.

## Optional Extras

| Extra | Purpose |
| --- | --- |
| `backstop-ai[metrics]` | Prometheus metrics export |
| `backstop-ai[anthropic]` | Anthropic SDK support |
| `backstop-ai[redis]` | Shared/distributed budget across replicas |
| `backstop-ai[otel]` | OpenTelemetry metrics export |
| `backstop-ai[fastapi]` | Gateway/sidecar mode |
| `backstop-ai[tokenizers]` | Optional token counting support |
| `backstop-ai[test]` | Test dependencies |

## Supported Behavior

| Capability | Local Mode |
| --- | --- |
| Global token budget | Supported |
| Tenant token budget | Supported in-process |
| Priority admission | Supported |
| AIMD concurrency | Supported |
| Retry handling | Supported |
| Circuit breaker | Supported (per-tenant opt-in) |
| Streaming | Supported |
| Response caching | Supported (exact + semantic) |
| Fallback chains | Supported (priority-aware) |
| Agent guardrails | Supported |
| Cloud-quota auto-tuning | Supported |
| Cost forecasting → enforcement | Supported |
| Audit log | Supported (tamper-evident) |
| Secret provider | Supported |
| Prometheus metrics | Optional |
| OpenTelemetry | Optional (`otel` extra) |
| Distributed budgets | Optional (`redis` extra) |
| Gateway / sidecar | Optional (`fastapi` extra) |
| Shadow / canary rollout | Supported |
| Hosted control plane | Planned |

"Supported" in this table means the feature ships and is documented. It does
**not** mean CI exercises it. The `extras` job installs `redis`, `otel`,
`fastapi` and `tokenizers`, so those code paths are imported and the suite runs
against them; the distributed-budget path still needs a live Redis server,
which CI does not provision, and the gateway is never started end to end.

## TypeScript package

A separate `backstop-ai` on **npm** implements a subset of the above for the
OpenAI TypeScript SDK. It is not covered by anything in this page: it is a
different interception strategy (`client.chat.completions.create` patching, not
transport injection), has no Anthropic support, and roughly half the config
surface. It *is* in CI — its typecheck, build and tests run on every push, and
CI checks that its version agrees with the Python distribution's — but the
tables here describe the Python package, not it.

## Compatibility Policy

Until Backstop reaches a stable 1.0 release:

- Pin provider SDK versions in production if transport compatibility is critical.
- Run unit tests and real-provider smoke tests before provider SDK upgrades.
- Report compatibility issues with the provider issue template.
