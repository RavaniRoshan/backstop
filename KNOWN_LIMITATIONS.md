# Known Limitations

**There are known gaps, and they are listed below.** Until this file was
rewritten it opened with "No known limitations", which was false in a way that
mattered: the ledger records streaming cost as an estimate taken at dispatch. A
limitation list that says it is empty is worse than no list, because a reader
stops looking.

Each gap names its owner and the first release expected to close it. A gap that
is closed is removed here and covered by a test, not marked done in prose. The
shared Redis money path is the most recent example: it had no test at all, and
is now covered by `tests/test_redis_budget.py` against a real server in the
`shared-budget` CI job, which fails if the tests skip.

## Known gaps

| Gap | Consequence | Owner | First fix expected |
| --- | --- | --- | --- |
| **A stream's terminal usage is validated against synthetic SSE, not a live provider stream.** The dispatch estimate and the terminal record are written and folded correctly, but the bytes the tests replay were assembled by hand from documented shapes. Real cancellation timing, chunk fragmentation and the exact usage footer of a funded key have not been captured. | A provider that reshapes or omits its usage block settles the request as `missing` or `partial` carrying the estimate. That is labelled, not measured — a floor, never a confident wrong number. | ledger | When a consented live-stream capture is added to the fixtures |
| **The OpenAI Agents SDK adapter is proven offline, not against a live provider.** The wrap, the run label, the before-dispatch denial and the sibling behaviour are all exercised in `tests/test_openai_agents_adapter.py` against a mock transport, at `openai-agents` 0.26.2 only, and only where that SDK imports against the installed `openai` pin — on the CI floor row (`openai==2.37.0`) the SDK itself fails to import, so the file skips with that reason instead of pretending to pass. | A live run could differ in ways the mock does not model — tracing exports, retries, or a provider usage shape — and no other SDK version is claimed. | adapters | When a consented live Agents SDK run is recorded (needs a funded key; not planned in CI) |
| **The statement importer has never been validated against a real invoice.** The coverage path (`reconcile_statement`, and the coverage block `backstop reconcile` now renders) computes the denominator and separates credits, tax, other non-token charges, currency, missing rows, stale rates and suspected disputes, but every number it produced in this repository came from synthetic statements. | Reconciliation and chargeback figures are engineering estimates, not billing. An item priced at zero and an unpriced item are kept distinct, but coverage is not proven against a provider statement. | ledger | After one consented partner statement is reconciled end to end (audit item J) |
| **The playground-to-proof claim has not been measured with human testers.** The console playground now links to the released wheel's keyless proof and the exact four-line diff, labelled simulation versus observed, but "four of five first-time testers finish the proof unaided in ten minutes" is a target. No five-person session has been run. | The activation rate is unknown; the bridge itself is shipped and testable. | docs, web | After five first-time testers are observed completing `backstop verify` |
| **The durable outbox and the versioned policy document are flag-gated prototypes.** `outbox_dir` and `policy_document_dir` are covered by `tests/test_outbox.py` and `tests/test_policy_document.py`, but no independent team runs either against its own infrastructure, and the policy document is read at start-up only (a change is a restart, not a live reload). | The two features exist to answer "is this the blocker?" before it is productised; a deployment that turns them on is running code whose operational shape has not been proven outside this repository. | delivery, runtime | After two independent teams name the same operational blocker and one accepts a procurement-backed pilot |
| **A hold taken in Redis is never reaped if Redis fails before settlement.** If the server is lost after a reservation and before the commit, the commit raises, the stale hold stays in the hash, and a restored Redis still counts it against the ceiling. Nothing reconciles it automatically. | A shared dollar or token budget can read low after a Redis incident until an operator expires or clears the stale fields; it never over-reports available money. | runtime | When a hold carries an expiry or a reconciliation pass exists |
| **A Redis failure surfaces as the Redis client's exception, not a Backstop one.** The shared backend does not wrap a connection error, so application code that catches only `BudgetExceededError` will not catch an unavailable Redis. | The request is not dispatched (fail-closed), but the error type is an implementation detail the caller has to know. | runtime | When the shared backend wraps infrastructure failures in a named Backstop error |
| **`mypy` does not gate CI.** The step runs with `|| true`. | Type errors are reported but cannot fail a build. | CI | When the annotation backlog is small enough to gate on |
| **No live provider call runs in CI.** | Enforcement-error propagation and pricing are proven against mock transports and the bundled catalog, not against a provider. | runtime | Not planned: a live call in CI would need a funded key and a stable cost |

What follows separates deliberate contracts (scope the product consciously
owns) from verification scope (checks that were and were not run), so a future
session does not mistake a contract for a bug or a contract for a promise to
change.

## Deliberate contracts

These are design decisions, not gaps.

- **The dashboard is read-only by design.** The runtime exposes a read-only
  snapshot (`GET /api/snapshot`) and the console renders it. There is no
  control-plane mutation API, so no budget, policy or provider edit is sent
  anywhere. Settings label every control as browser-local.
- **Enforcement fails closed when shared state is unreachable.** A budget the
  process cannot verify is not spent: an unavailable Redis raises before
  dispatch rather than falling back to a local counter. There is deliberately
  no fail-open switch, and unavailability is not silently reported as a budget
  denial. See [docs/pilot.md](pilot.md#3-when-redis-is-unavailable).
- **Live telemetry is opt-in.** The console connects to a runtime the operator
  names in the connect dialog; the endpoint and bearer token are stored in
  `localStorage` (`backstop-console-endpoint`, `backstop-console-token`) and
  never shipped in a bundle. Without a connection the console says so and shows
  empty states — it never invents data.
- **Simulation is labelled simulation.** The site playground and the console
  playground compute budget/admission/breaker behavior with the pure functions
  in `apps/console/src/lib/simulation.ts`. They are a browser model, visibly
  labelled, not live enforcement.
- **The marketing and docs output is static.** `web/dist` is plain files: Astro
  prerendering for marketing and docs, a client-rendered Vite MPA for the
  console. There is no request-time server, no cookie session and no API route
  in the static tree. A live runtime is reached from the browser, by the
  operator's choice.
- **The marketing console route is `noindex`.** Console HTML shells are excluded
  from the sitemap and carry `robots: noindex`; the sitemap and canonicals cover
  only the indexable marketing and docs pages. That is intentional.
- **Omitted routes stay omitted until truthful content exists.**
  `/blog`, `/about`, `/community` and `/pricing` are not linked from
  navigation, footer or sitemap. Backstop is MIT-licensed with no paid tier and
  no published posts, maintainer narrative or community channel.
- **Documentation chrome is Blume's.** The docs shell (sidebar, search, TOC,
  pager, copy-as-markdown, theme control) is provided by Blume; the content,
  routes, theme attribute and search are shared with the marketing site. The
  shell now uses the same Geist / Geist Mono faces as the rest of the web.
- **A price date is per event, not per group.** `CostBreakdown.rate_effective_from`
  names the rate card that priced each event. A charge-back row reports
  `price_source`, and a group that spans two rate dates reports `mixed` there;
  one date for a multi-date group would be a fabricated single answer.
- **Product claims are limited to what the repository proves.** No customer
  logos, testimonials, usage statistics or SLAs. Observability is described
  exactly as shipped: Prometheus via `[metrics]`, OpenTelemetry via `[otel]`,
  and the six alert rules in `observability/prometheus-alerts.yml`. The only
  benchmark figures are the reproducible ones under `benchmarks/` and in
  `docs/benchmark-results-*.md`.

## Verification scope

Run and passing in this workspace:

- `pnpm -r typecheck`, `pnpm test:unit` (6/6), `pnpm build`, `pnpm verify`
  (52 pages, 35 required routes, no broken links), `pnpm verify:workspace`
  (live bundle clean, demo fixtures present), and a production build.
- Python: `python3 -m pytest tests/test_dashboard_wsgi.py tests/test_dashboard_ui.py -q`
  (57 passed), including the new CORS preflight/allowed/disallowed cases.
- Browser: Playwright Chromium route crawl, horizontal-overflow sweep at
  320/390/768/1024/1440/1920, keyboard interaction suite, axe-core 4.10.2 sweeps
  in light, dark and 390 px. The one documented axe exemption is the decorative,
  `aria-hidden` footer wordmark (WCAG 1.4.3 logotype exemption).
- Local Core Web Vitals on a no-latency static server: LCP 152–396 ms,
  CLS ≤ 0.0002 (see `TEST_REPORT.md`). Field data cannot be reported without
  real traffic.

Checks not performed, stated plainly rather than counted as limitations:

- Screen-reader session testing (VoiceOver/NVDA) was not run; accessibility is
  covered by axe plus manual keyboard and screenshot review.
- Firefox and WebKit are not installed in the local Playwright cache; browser QA
  used Chromium only, with standards-based CSS/JS otherwise.
- Visual review is screenshot inspection, not automated pixel diffs.
- CDN compression and edge-cache behavior on Vercel are not measured; local
  numbers are uncompressed upper bounds.

## Where the contracts are owned

- `ARCHITECTURE.md` — data flow, the `/api/snapshot` contract, the demo/live
  build split, the console transport and storage keys.
- `docs/dashboard.md` — the runtime's read-only dashboard and its CORS/token
  setup.
- `AGENTS.md` — the invariants future sessions must keep (no fixtures in live
  bundles, tokens only, verification gate, this file lists only genuine gaps
  with an owner and a first fix).
- `CONTRIBUTING.md` — setup, the test markers, and how to run the shared-budget
  tests against a real Redis.
- `MAINTAINERS.md` — review, release and triage expectations, including the
  release check that a skipped Redis test counts as a failure.
- `TEST_REPORT.md` — exact commands and results for every pass.
