# Known Limitations

## Data and backend

- **No live telemetry API is available in this repository.** The console has two build
  modes behind the `@workspace` alias: `demo` (`pnpm build`, local preview) resolves
  `src/data/demo.ts` with deterministic fixtures and a "Simulated data" chip; `live`
  (`pnpm build:live`, used by `pnpm build:production` and Vercel) resolves
  `src/data/live.ts`, an empty adapter. In live mode the shell shows "No adapter" and
  every data page renders an explanatory empty state. No request is made to a Backstop
  runtime in either mode. `pnpm verify:workspace` gates the split by grepping the emitted
  console JS for fixture identifiers.
- **The live adapter has no transport yet.** `src/data/live.ts` implements the
  `TelemetryAdapter` interface with empty results. Wiring a collector means replacing the
  method bodies (or fetching from an endpoint) without touching pages; until then the
  production console is honest but empty, and the fixture showcase is the default local
  build.
- **No authentication or control-plane API.** Dashboard settings are read-only; no
  mutation is sent anywhere. Do not represent them as operational.
- **The playground is a browser simulation.** It implements the documented budget
  arithmetic, admission ordering and circuit transitions. It is not, and must not be
  presented as, live enforcement. Provider latency and network behavior are modeled
  simply and labeled as such. Concurrency is modeled as admission slots in arrival order; the
  runtime schedules per request.

## Product claims deliberately absent

- No customer logos, testimonials, usage statistics or SLAs.
- Observability integrations are stated exactly as the package ships them: Prometheus via
  `[metrics]` and OpenTelemetry via `[otel]`, with the six alert rules in
  `observability/prometheus-alerts.yml`. No Datadog exporter, no hosted metrics backend and
  no dashboards-as-a-service are claimed.
- No benchmark figures beyond the repository's 0.0972 ms p50 control path, 8/10 offline
  blocks at a 500-token budget, and the MIT/Python 3.10–3.12 facts.

## Routes intentionally omitted

| Route | Reason |
|---|---|
| `/blog` | No written posts exist in the repository |
| `/changelog` | Release notes beyond the current version are not available in this workspace |
| `/about` | No company or maintainer narrative is available beyond the GitHub repository |
| `/community` | No community channel is documented |
| `/pricing` | Backstop is MIT-licensed with no paid tier documented |

These are not linked from navigation, footer or sitemap. Add them only when truthful
content exists.

## Platform

- Static output (`web/dist`): the Astro site is prerendered and the console is a Vite
  multi-page app; there is no server rendering at request time, no cookies and no API
  routes. Any future live dashboard requires a separate hosted service and an adapter
  matching the shape of `apps/console/src/lib/telemetry.ts`.
- Canonical URLs and social images target `https://ravaniroshan.github.io/backstop`
  (set in `apps/site/src/layouts/Base.astro` and `astro.config.mjs`). Assets resolve from
  the domain root; hosting under a subpath would require setting Astro's `base` and
  rebuilding.
- Documentation search is Blume's client-side index over the generated docs manifest;
  there is no full-text index service.

## Documentation scope

- Documentation chrome is Blume's own shell, so docs pages use Blume's Inter / IBM Plex
  Mono and its violet accent rather than `packages/typography`. Content, routes, theme
  attribute and search are shared; the docs header is not the marketing nav.
- **Docs pages carry no breadcrumb trail.** The Blume vendor layout provides the sidebar,
  TOC, pager and copy-page control but no breadcrumb component; adding one means patching
  the vendored shell, which is tracked as upstream work rather than forked locally.
- Docs are rendered from the repository's own `docs/*.md` through Blume, copied into
  `apps/site/.content` by `apps/site/scripts/prepare-content.mjs`, not restated in
  hand-written pages. Editing `docs/` changes the site on the next build. `llms.txt` and
  `docs/assets/` are copied into `public/` by the same script.
- The pages are only as current as `docs/`; a runtime change that does not update the
  markdown is invisible to the site.
- The TypeScript SDK is described as a partial OpenAI port — no ledger, shadow mode or
  dollar budgets. Pages say so explicitly rather than implying parity.
- Version-scoped pages (`/docs/installation`, provider ranges) must be re-read whenever
  the runtime releases change.
- **Docs search dismissal is two-stage.** In the Blume search dialog the first Escape
  clears the open results listbox and the second closes the dialog. That is standard
  combobox behavior, not a stuck overlay.

## Console interaction layer

- **Settings preferences are session-only.** Density and reduced-motion switches write to
  `sessionStorage` and apply `data-density` / `data-motion` on `<html>`; they reset in a
  new session and are never sent to a runtime. The panel says so.
- **The command palette searches a static route manifest.** It covers the 16 console
  entries plus guide links; it is not a full-text search over docs or telemetry. Docs
  search remains Blume's own index.
- **Toasts confirm local UI actions only** (filter reset, simulation export, trace replay).
  Nothing is persisted or transmitted.
- **The first-run panel is dismissible once per browser.** Dismissal writes
  `localStorage["backstop-console-started"]`; clearing site data brings it back. It only
  renders when the workspace is simulated.
- **The request inspector is a Base UI Dialog.** Focus trap, Escape close and focus
  return to the opening row come from the library; the drawer is a portal surface and
  carries `.app-theme` so dark mode resolves the console palette.
- **The console entry bundle is large.** Base UI's dialog, cmdk, sonner and Motion are
  shared by every console view, so `main-*.js` is ~548 kB (~175 kB gzip). Per-view chunks
  stay small (5–121 kB). This is acceptable for a `noindex` internal console; a public
  dashboard should split the palette and toast layer behind interaction.
- **The analytics chart is a deterministic series.** uPlot renders the fixture's allowed
  and blocked buckets; there is no live metrics endpoint, no downsampling and no
  streaming.

## Accessibility and browser coverage

- Automated checks are axe-core 4.10.2 sweeps over all 51 routes in both themes plus
  390 px mobile, combined with manual keyboard and screenshot review. Screen-reader
  session testing (VoiceOver/NVDA) has not been performed.
- The single accepted axe finding is `.footer-signature` — the outsize decorative
  wordmark in the marketing footer. It is `aria-hidden` artwork and WCAG 1.4.3 exempts
  logotypes from contrast; it is intentionally the faintest element on the page. Changing
  its brightness would alter the footer design, so the exemption is documented instead.
- All browser testing used the Chromium in the local Playwright cache. Firefox and WebKit
  are not installed; cross-engine differences are covered by standards-based CSS/JS only.

## Deployment

- **Production is Vercel:** <https://backstop-site-zeta.vercel.app> (project
  `backstop-site`, Root Directory `web`, framework Astro, build `pnpm build:production`,
  output `dist`). Pushes to `main` deploy automatically; the same static tree carries
  marketing, docs, playground and console. `build:production` composes the console with
  `--mode live`, so the deployed console contains no demo fixtures. Local preview uses
  `pnpm build` (demo) so the fixture views are visible.
- The build origin is an environment variable, not a constant. `SITE_URL` on the project
  is `https://backstop-site-zeta.vercel.app`; unset, the build falls back to
  `https://ravaniroshan.github.io/backstop`. It drives canonicals, OpenAPI servers,
  robots, the sitemap and the `.well-known` catalogs. `SITE_BASE` must stay unset for a
  root deployment.
- `vercel.json` in `web/` carries the build settings and the Blume response headers
  (Markdown content types, CORS on discovery docs, CSP on SVG assets). `cleanUrls` and
  `trailingSlash: false` match the site's slashless canonicals.
- The legacy GitHub Pages workflow (`.github/workflows/pages.yml`) still references the
  retired `site/` directory. It is not the deployment path anymore; use Vercel.
- A plain local static server returns its own 404 body. On Vercel, `dist/404.html` is
  served for unknown paths (verified with a live request).

## Verification

- `scripts/verify.mjs` runs with Node and no extra dependency after `pnpm build`. It
  checks routes, static `<main>` landmarks and internal links, not behavior. Screenshot
  and interaction QA uses the Chromium already in the local Playwright cache against
  `web/dist` on port 3002; no Playwright package ships in the workspace. Audit scripts
  live in `/tmp/pw` and are intentionally not committed.
- Performance budgets are measured locally only. Field Core Web Vitals cannot be reported
  without real traffic.
- Visual regression is screenshot review, not pixel-diff automation.
- The Vercel deployment was verified live: `/`, `/docs/quickstart`, `/dashboard`,
  `/playground`, `/integrations` and `/docs/ledger` return 200, unknown paths return 404,
  and canonicals/robots/sitemap carry the production alias. CDN compression and edge
  behavior are not measured; the local audit numbers are uncompressed upper bounds.
