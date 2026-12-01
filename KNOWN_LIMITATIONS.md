# Known Limitations

## Data and backend

- **No live telemetry API is available in this repository.** The dashboard and its
  subpages render a deterministic simulated dataset through `lib/telemetry.ts`. Every
  surface carries a "Simulated" label. No request is made to a Backstop runtime.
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

- Static export (`output: "export"`): no server rendering at request time, no cookies, no
  API routes, no middleware. Any future live dashboard requires a separate hosted
  service and an adapter implementing `TelemetryAdapter`.
- The site is deployed under a configurable base URL: `NEXT_PUBLIC_SITE_URL` at build
  time for metadata, `SITE_URL` for `scripts/postbuild.mjs`. Defaults target
  `https://ravaniroshan.github.io/backstop`. No `basePath` is set, so assets resolve from
  the domain root.
- Documentation search is client-side over a static manifest; there is no full-text index
  service.

## Documentation scope

- Docs are rendered from the repository's own `docs/*.md` through `lib/docs.ts`, not
  restated in hand-written pages. Editing `docs/` changes the site on the next build.
  `llms.txt` and `docs/assets/` are copied into `public/` by `scripts/prepare-docs.mjs`.
- The pages are only as current as `docs/`; a runtime change that does not update the
  markdown is invisible to the site.
- The TypeScript SDK is described as a partial OpenAI port — no ledger, shadow mode or
  dollar budgets. Pages say so explicitly rather than implying parity.
- Version-scoped pages (`/docs/installation`, provider ranges) must be re-read whenever
  the runtime releases change.

## Verification

- Playwright is the Python binding already installed in this environment; no Node
  Playwright package is added. `scripts/verify-web.py` must run after `npm run build`
  with a static server on port 3001.
- Performance budgets are measured locally only. Field Core Web Vitals cannot be reported
  without real traffic.
- Visual regression is screenshot review, not pixel-diff automation.
- There is no automated contrast check and no axe-core pass. Headings-visible, keyboard,
  overflow and reduced-motion checks run in `verify-web.py`; contrast is a manual review
  item.
