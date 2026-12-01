# Known Limitations

## Data and backend

- **No live telemetry API is available in this repository.** The dashboard and its
  subpages render a deterministic simulated dataset through
  `web/apps/console/src/lib/telemetry.ts`. Every surface carries a "Simulated data" chip.
  No request is made to a Backstop runtime.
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

## Console interaction layer

- **Settings preferences are session-only.** Density and reduced-motion switches write to
  `sessionStorage` and apply `data-density` / `data-motion` on `<html>`; they reset in a
  new session and are never sent to a runtime. The panel says so.
- **The command palette searches a static route manifest.** It covers the 16 console
  entries plus guide links; it is not a full-text search over docs or telemetry. Docs
  search remains Blume's own index.
- **Toasts confirm local UI actions only** (filter reset, simulation export, trace replay).
  Nothing is persisted or transmitted.
- **The console entry bundle is large.** Base UI's dialog, cmdk, sonner and Motion are
  shared by every console view, so `main-*.js` is ~548 kB (~175 kB gzip). Per-view chunks
  stay small (5–121 kB). This is acceptable for a `noindex` internal console; a public
  dashboard should split the palette and toast layer behind interaction.
- **The analytics chart is a deterministic series.** uPlot renders the fixture's allowed
  and blocked buckets; there is no live metrics endpoint, no downsampling and no
  streaming.

## Verification

- `scripts/verify.mjs` runs with Node and no extra dependency after `pnpm build`. It
  checks routes, static `<main>` landmarks and internal links, not behavior. Screenshot
  and interaction QA uses the Chromium already in the local Playwright cache against
  `web/dist` on port 3002; no Playwright package ships in the workspace.
- Performance budgets are measured locally only. Field Core Web Vitals cannot be reported
  without real traffic.
- Visual regression is screenshot review, not pixel-diff automation.
- There is no automated contrast check and no axe-core pass. Contrast, keyboard behavior
  and reduced-motion states are manual/screenshot review items.
