# Pilot packet

Everything a reviewer needs to answer one question before a staging pilot:
**what are we taking on, and what happens when it goes wrong?**

This page is for the person who has to approve the dependency — the staff
engineer, the security reviewer, the FinOps partner — not for the engineer who
runs `pip install`. It is deliberately short, and every claim below is a
pointer to the code, a test or a command you can run, not a promise.

Backstop is MIT-licensed, maintained by one person, and has no SLA. If a pilot
needs a contractual commitment, that is a conversation, not something this
page can grant.

## 1. What leaves the process

**By default, nothing.** The package has no telemetry, no update check, no
analytics and no hosted control plane. It makes exactly the provider calls the
application already makes, with the same bodies, through a wrapped transport.
`backstop verify` proves the guardrail against an in-process
`httpx.MockTransport`; it opens no socket and needs no key.

Everything else is opt-in, and each path is listed here with what it carries:

| Path | Enabled by | What leaves | Where it goes |
| --- | --- | --- | --- |
| Provider calls | the application itself | the request the app already sent | the provider the app already uses |
| Spend ledger | `ledger_enabled`, optionally `ledger_path` | one priced record per completed request — token counts, model, latency, cost, the attribution strings the app set | a local JSONL file, or an in-memory ring. **Never** off the machine by itself |
| Shared budget | `redis_url` / `shared=True` | counters only: the `total`, `spent`, `reserved` (tokens) and `total_usd`, `spent_usd`, `reserved_usd` (micro-dollars) fields of one hash | the Redis server you name. No prompts, no per-request rows, no tenant names |
| Budget alerts | `webhook_endpoints` | a small JSON body — tenant id, used, limit, and event-specific numbers such as `calls_remaining`; with `outbox_dir`, that body is also journaled to a local NDJSON file before the first network call | the endpoints you configure, signed with `Webhook-Signature` (HMAC, `v1,<digest>`), `Webhook-Id` and `Webhook-Timestamp` |
| Audit sink | an `AuditSink` you construct (e.g. `VectorAuditSink`) | audit records; fields marked PII are redacted unless you pass `pii=False` | the collector you name |
| Prometheus / OTel | `metrics` / `otel` extra, as configured by your app | counters, gauges and histograms — no prompt text, no unbounded labels | scraped by your Prometheus, or exported by your OTel exporter |
| Dashboard | `Dashboard(...)` | nothing outbound | serves a **read-only** `GET /api/snapshot` on the bind address you choose; CORS is closed unless you pass `--cors-origin` |

The request bodies, prompts, responses and API keys never pass through
Backstop to any third party. Prompt text can reach the ledger's `attribution`
fields only if the application puts it there — the SDK does not record it.

Two consequences worth saying plainly:

- **The ledger is the sensitive surface.** It is a local file of per-request
  costs, identifiers and whatever attribution the app adds. Treat it like
  application logs: retention, permissions and redaction are the operator's
  responsibility. `backstop ledger export` and `backstop incident` emit
  sanitised output; the raw JSONL does not.
- **Redis holds money state, not content.** If your security review cannot
  approve a Redis dependency, the local backend enforces the same ceilings
  within one process; only cross-replica coordination is lost.

## 2. What is in scope, and what is not

The promise is narrow on purpose:

> A budget on one Python agent run. The next covered model call that will not
> fit is denied before it is dispatched, and the maintainer can see why.

**In scope**, and tested: token and dollar ceilings on the wrapped model calls a
Python process makes; per-run, tenant and parent/child scopes, local unless
Redis is configured; estimate-based admission (a declared output limit makes the
estimate an upper bound) and the stricter `budget_usd_strict`; shadow mode;
streaming settlement with a labelled terminal record; the spend ledger and its
charge-back export; one framework recipe (OpenAI Agents SDK, offline-proven).

**Explicitly out of scope for a pilot**, and stated in
[KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md):

- **Work already accepted by a provider.** A denial stops the *next* dispatch.
  A request already in flight bills whatever the provider charges.
- **Unpriced models.** A model the bundled catalog cannot price is recorded
  with `cost: null` — a visible hole, never a zero. `budget_usd_strict` refuses
  such a request before dispatch; the default admits it on token estimate.
- **Tool, retrieval, storage and other non-model spend.** Backstop sees model
  calls, not your whole bill.
- **Provider invoices.** The ledger is an engineering estimate. Reconciliation
  against a real statement is audit item J, and until a partner statement is
  reconciled it is not billing.
- **The TypeScript port.** OpenAI only, no ledger, no dollar budgets, no
  Anthropic. Use the Python package for the money features.
- **Distributed enforcement beyond Redis' own guarantees.** Concurrent workers
  are atomic against one Redis; Redis failover, eviction and partition
  behaviour are your Redis' properties, and Backstop does not test them.

## 3. When Redis is unavailable

There is **no fail-open mode.** If the shared backend cannot be reached when a
request tries to reserve, the Redis client's connection error propagates out of
the wrapped call: the request is not dispatched, no hold is taken, and the
application sees the Redis exception — not a `BudgetExceededError`, because it
is not a budget decision but an infrastructure failure. That is the intended
posture for a money guard: refuse to spend what you cannot account for.

Two honest edges:

- The error is the Redis client's own type. Catching `BudgetExceededError`
  alone will not catch it; a pilot should catch both and decide its own
  fallback (queue the work, alert, or fail the run).
- If Redis is lost **after** a hold is taken and before settlement, the commit
  raises, the hold stays where Redis left it, and the request's provider cost is
  whatever the provider charged. A restored Redis still holds the stale
  reservation. There is no reaper that reconciles a lost hold today — expiry is
  the operator's tool. This is recorded as a gap in
  [KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md), not worked around silently.

## 4. Supported versions

Full matrix, including the unsupported rows and why:
[docs/compatibility.md](compatibility.md). The short form:

| Surface | Tested range |
| --- | --- |
| Python | 3.10, 3.11, 3.12, 3.13 |
| `openai` | `>=2.37,<4` (2.37.0, 3.14.0, latest on one cross-check row) |
| `anthropic` | `>=0.98,<2` (0.99.0, 1.6.0) |
| `openai-agents` | `0.26.2` only (`>=0.26.2,<0.27`) |
| Redis | any server the `redis` Python client supports; the CI job runs a local 7.x |
| OS | Linux (`ubuntu-latest`) only — no Windows or macOS job |

Below the floors (`openai<2.37`, `anthropic<0.98`) the provider SDK catches
every transport exception and re-raises it as `APIConnectionError`, so the
budget denial is invisible to application code. Backstop warns on those
versions; it does not refuse them. Pin provider SDKs for a pilot.

## 5. Upgrade and rollback

**Pin the exact version.** `backstop-ai==X.Y.Z` in the pilot's lockfile, not a
range. The compatibility policy is explicit that provider SDK upgrades should
be tested against Backstop before they ship.

**Upgrade one worker at a time.** The package is in-process: an upgrade is a
deploy. Run `backstop doctor` after installing to see what the environment
actually is, and `backstop verify` to prove the installed wheel still denies a
runaway loop before sending real traffic.

**Rollback is a reinstall** of the pinned version. Two data boundaries to know:

- **The ledger.** Records are JSONL with a `schema_version`. The current writer
  emits `"1.1"` and reads both `"1.0"` and `"1.1"`. A reader built before 1.1
  validates exactly the 1.0 field set and will reject a 1.1 line. Rolling the
  package back across that boundary does not corrupt anything, but the older
  reader cannot load newer lines — keep the file, and roll the reader forward
  (or export to CSV first).
- **Redis.** The budget hash is plain integers and micro-dollars. A rollback
  keeps using it; a version that wrote a dollar field an older build does not
  know is still ignored, not misread, because each field is read by name.

Rehearse the rollback once in staging with traffic, and record how long normal
traffic took to resume. That rehearsal is what turns "we can roll back" into a
fact.

### Fleet policy documents and durable alerts (opt-in prototypes)

Two fleet-shaped controls ship behind explicit flags. Both are **off by
default**, and both are prototypes: whether they become product depends on two
independent teams naming the same operational blocker, which is recorded in
[KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md).

- **`policy_document_dir`** — the runtime reads `<dir>/policy.json` at start-up
  and applies its allowlisted fields (`budget_usd` as a decimal *string*,
  `budget_usd_strict`, `budget_usd_unpriced_policy`, `shadow`, `alert_tiers`,
  `default_max_output_tokens`). A refused update never overwrites the current
  document: the last-known-good file keeps being enforced, and the refusal is
  appended to `<dir>/policy-audit.ndjson` with the actor, the time and the
  changed keys. A `version` this build does not know is refused rather than
  guessed at. The document is read at start-up, so applying or rolling one back
  is a restart, never a redeploy.
- **`outbox_dir`** — budget alerts are journaled to disk before the first
  network call and retried with `backstop outbox drain`; see
  [docs/alerts.md](alerts.md#durable-delivery-opt-in). Delivery becomes
  at-least-once for a drained record, and the operator gets a per-event status
  instead of a best-effort attempt.

## 6. Supply chain: SBOM, provenance and signatures

Every push builds the same `build` job in
[`.github/workflows/ci.yml`](../.github/workflows/ci.yml), and a tag runs it to
completion. On a tag it produces, and attaches to the GitHub release:

| Artifact | How it is produced | How to check it |
| --- | --- | --- |
| `backstop_ai-X.Y.Z-py3-none-any.whl`, `backstop_ai-X.Y.Z.tar.gz` | `python -m build`, then `twine check`; the wheel is inspected for stray `.backup`/`.pyc` files and a missing `py.typed` | `pip install` it into an empty venv and run `backstop verify` |
| `<artifact>.sigstore.json` | `cosign sign-blob --bundle`, keyless, signed by the workflow's OIDC identity | `cosign verify-blob --bundle <bundle> --certificate-identity-regexp 'https://github.com/RavaniRoshan/backstop/.*' --certificate-oidc-issuer https://token.actions.githubusercontent.com <artifact>` |
| `sbom.spdx.json`, `sbom.spdx.json.sigstore.json` | `anchore/sbom-action` (SPDX-JSON), then the same keyless signing | same `cosign verify-blob` against the SBOM's bundle |
| build provenance | `actions/attest-build-provenance` over `dist/*`, persisted through the attestations API | `gh attestation verify dist/backstop_ai-X.Y.Z-py3-none-any.whl --repo RavaniRoshan/backstop` |

The SBOM is also uploaded as the `sbom` workflow artifact on every run, so it is
available for a main-branch build that was never tagged.

**What the last release actually carries.** `v0.8.0` shipped the wheel, the
sdist and their signature bundles. It did **not** attach the SBOM to the
release, and no provenance attestation was checked for this packet. The
signing and attachment steps above are the current workflow; the next tag is
the first that can be checked against this table. The pilot packet says this
so a reviewer does not go looking for an SBOM on `v0.8.0` and conclude the
process is broken.

## 7. What the guardrail costs

Measured, not estimated, on one WSL2 host with a mock provider — no network, no
model latency, a single sequential loop:

| Ledger | 94 B payload, p50 | 4 KB payload, p50 |
| --- | ---: | ---: |
| off (shipped default) | 0.1196 ms | 0.1259 ms |
| on | 0.2550 ms | 0.2696 ms |

Three runs each, medians; command, fixture and full environment in
[docs/benchmark-results-2026-12-05.md](benchmark-results-2026-12-05.md). The
ledger roughly doubles the control path, which is why it is off by default.

These are **not** throughput or tail-latency numbers for a real workload. A
pilot should measure its own: same corpus, same concurrency, wrapped and
unwrapped, ledger off and on, and report p50/p95/p99 plus the dispatch count.
The `benchmarks/` directory has the harness to start from.

## 8. Who to contact, and on what terms

| Topic | Route |
| --- | --- |
| Security vulnerability | Private vulnerability reporting on the repository, or a minimal public issue asking for a private channel — see [SECURITY.md](../SECURITY.md). Do not put exploit detail in a public issue |
| Bug with a reproduction | A GitHub issue with the smallest repro you can build; these are triaged first |
| Compatibility question | The issue template, with the versions `backstop doctor` prints |
| A pilot you want reviewed | Open an issue describing the deployment shape (provider, topology, scope) — that is the same information this page asks for |

**Terms.** MIT-licensed. Best effort, no SLA, no paid support tier, one
maintainer. Security reports are acknowledged before public disclosure; bug
reports get a decision, not silence. The maintainer is not responsible for
debugging your application, guaranteeing uptime, or supporting a fork —
[MAINTAINERS.md](../MAINTAINERS.md) says the same thing, in more detail.

**What a pilot is expected to give back.** A first-run report (what broke, with
versions), one real workload's shape if you are willing, and an honest answer to
"did the guard deny the right run, and did legitimate work keep running?" That
feedback is the point of a pilot; the code cannot manufacture it.
