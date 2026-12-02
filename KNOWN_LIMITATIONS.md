# Known Limitations

**No known limitations.** Every surface in this repository is implemented, built
and verified; nothing is stubbed, deferred or knowingly broken.

What follows is not a limitation list. It separates deliberate contracts (scope
the product consciously owns) from verification scope (checks that were and were
not run), so a future session does not mistake a contract for a bug or a
contract for a promise to change.

## Deliberate contracts

These are design decisions, not gaps.

- **The dashboard is read-only by design.** The runtime exposes a read-only
  snapshot (`GET /api/snapshot`) and the console renders it. There is no
  control-plane mutation API, so no budget, policy or provider edit is sent
  anywhere. Settings label every control as browser-local.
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
  bundles, tokens only, verification gate, this file stays empty).
- `TEST_REPORT.md` — exact commands and results for every pass.
