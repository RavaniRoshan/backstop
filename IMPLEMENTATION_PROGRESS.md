# Implementation Progress

Legend: `done` = shipped and verified in this workspace; `active` = being implemented;
`pending` = not started.

| Task | Deliverable | Status |
|---|---|---|
| 0 | Goal, plan and decision documents | done |
| 1 | Route manifest + `scripts/verify-web.py` harness | done |
| 2 | DESIGN / ARCHITECTURE / decisions / limitations docs | done |
| 3 | Content model + page primitives | done |
| 4 | Product pages (5) | done |
| 5 | Solution pages (4) | done |
| 6 | Nav / footer / sitemap wiring | done |
| 7 | Integrations, benchmarks, security, architecture pages | done |
| 8 | Get-started flow | done |
| 9 | Homepage gap sections | done |
| 10 | Deterministic simulation engine | done |
| 11 | Playground UI | done |
| 12 | Dashboard shell + telemetry adapter | done |
| 13 | Dashboard pages | done |
| 14 | Documentation expansion + llms.txt | done |
| 15 | Theme control (system/light/dark, persisted) | done |
| 16 | SEO, accessibility, performance pass | done |
| 17 | Final verification + delivery report | done |

## Log

- 2026-12-01: Ecosystem goal created; route contract, design system, architecture and
  dependency decisions recorded. Existing home, guardrails, runtime and docs pages are
  the verified baseline (see `TEST_REPORT.md`).
- 2026-12-01: Tasks 3–6 shipped. `lib/ecosystem.ts` holds the five capability and four
  solution pages; `PageHero`, `ProductPageView`, `SolutionPageView` and `ScenarioCard`
  render them with the existing token system. Mega menu, mobile nav and the four-column
  footer now point at `/product/*` and `/solutions/*`. Verified: 9 new routes pass the
  harness at 1440/768/390 in both color schemes; menu Escape/focus and reduced-motion
  checks pass.
- 2026-12-01: Tasks 12–13 shipped. Routes split into `app/(site)` and `app/(app)`.
  The console owns `.app-theme` (lime/charcoal, light follows device preference), the
  `AppShell` sidebar/topbar, a typed `TelemetryAdapter` over deterministic fixtures in
  `lib/telemetry.ts`, and ten read-only pages: overview, requests, analytics, audit log,
  budgets, policies, agents, circuit breakers, providers, settings. Build emits 30 static
  pages; harness passes all 10 `/dashboard` routes, all 5 `/product` routes, all 4
  `/solutions` routes, `/runtime`, `/guardrails` and `/docs/*` that exist. Marketing and
  docs keep the violet palette. Footer and mega menu now link the console at `/dashboard/`
  and keep `/runtime/` as the interactive demo.
- 2026-12-01: Tasks 10–11 shipped. `lib/simulation.ts` is a pure deterministic model
  (budget, arrival order, concurrency slots, periodic provider failure, breaker
  threshold). `/playground/` lives in the console scope with three presets, six range
  controls, live KPIs, utilization meter, breaker state, an arrival-order decision log
  and a generated `Backstop.wrap(..., budget=…)` snippet. Harness passes 1 route;
  screenshots reviewed at 1440 light/dark and 390 light. Playground is linked from the
  mega menu, footer and console sidebar.
- 2026-12-01: Task 9 closed with the stack marquee. `StackMarquee` sits between the
  quickstart and resources sections: a violet-washed panel, a two-row counter-scrolling
  strip of square icon tiles (Python, TypeScript, OpenAI, Anthropic, Redis — the only
  documented stack items), hover pause, reduced-motion fallback and an sr-only item list.
  Brand paths come from Simple Icons (CC0 icons, trademarks remain with owners).
  Homepage now reads hero → proof → ticker → capabilities → lifecycle → budgets → runtime
  → quickstart → stack → resources → FAQ → closing. Full harness: 26 exported routes
  PASS; the only failures are the 20 sitemap routes still to be built.

- 2026-12-01: Tasks 7–8 shipped. Five marketing routes join the site scope:
  `/integrations` (support matrix, transport detection, explicit non-scope),
  `/benchmarks` (committed snapshot table, method, reproduction, caveats),
  `/security` (in-process boundary, retry ownership, MIT, what is not claimed),
  `/architecture` (four-stage request path, state/retry table) and `/get-started`
  (install, wrap, keyless verify, next surface). Each supplies its own metadata and a
  single `h1` through `PageHero`, and reuses the product primitives. Harness passes all
  five at 1440/768/390 in both schemes.
- 2026-12-01: Task 14 shipped. Fifteen documentation routes now cover installation,
  concepts, budget enforcement, circuit breakers, concurrency, isolation, integrations,
  Python and TypeScript SDKs, configuration, observability, examples, API, troubleshooting
  and contributing. `DocsSide` groups them under Start / Enforcement / Integration /
  Reference and scrolls when taller than the viewport; mobile falls back to wrapped links.
  `public/llms.txt` publishes the route map and repo-sourced facts for agents. Harness:
  all 18 docs routes PASS.
- 2026-12-01: Task 15 shipped. `lib/theme.ts` resolves system/light/dark; an inline script
  in `app/layout.tsx` sets `data-theme` before first paint from `localStorage`, so reloads
  do not flash. `ThemeToggle` in the site nav and the console topbar cycles
  system → opposite → system; the system step keeps following `prefers-color-scheme`
  changes. Both `globals.css` and `app-theme.css` now key their dark palettes on
  `:root[data-theme="dark"]` instead of a media query. Verified with Playwright: stored
  dark survives reload, explicit light overrides a dark OS, and dashboard routes follow
  the same attribute.

- 2026-12-01: Task 16 shipped. Every page carries unique title/description/canonical plus
  Open Graph tags; the homepage emits `SoftwareApplication` JSON-LD built from the repo
  facts. `/sitemap.xml` is generated from `lib/routes.ts`, `/robots.txt` points at it.
  Accessibility: skip link first in tab order, focus ring 2px solid, no unnamed buttons,
  no image without `alt`. Local measurement on `/` (1440, dark): LCP 408 ms, CLS 0 —
  localhost only, not field data.
- 2026-12-01: Task 17 shipped. Guard `rg -n "TBD|TODO|Lorem ipsum" app components lib`
  returns no hits; all eight decision documents exist and describe the shipped build
  (theme model corrected in DESIGN and ARCHITECTURE). Final gate: `npm run build`
  exit 0 and `verify-web.py` PASS 46 routes after the JSON-LD addition.

## 2026-12-01 — redefinition and single-repository consolidation

The earlier "done" bar (build exits 0, 46 routes verify) certified a site that was separate from
the product and stale against it. `research/backstop-web-ecosystem-gap-audit.md` records a
six-way audit, an adversarial verification pass and the upstream facts that override it, plus a
restated completion contract.

Structural change: the web app now lives at `backstop/site/`, inside the canonical repository,
replacing the Blume implementation (recoverable from git). The eight decision documents moved to
the repository root. `legacy/` was not carried into the repository. Preview: `site/out` on
`http://localhost:3001/`.

Still open, in priority order: docs must render `docs/*.md` instead of restating it; marketing
content must be brought to `v0.8.0` (dollar budgets, ledger, chargeback, priority admission,
detection, forecast, doctor, dashboard command, proxy mode, metrics); canonical URLs and per-page
Open Graph are claimed but absent; four marketing pages are unlinked; docs lack search, TOC and
breadcrumbs; the console has no interactive page body and lacks five proposed routes; the
playground has no Run/Pause/Replay/export/URL state; the token layer is missing required roles;
`COMPONENT_INVENTORY.md` does not exist.

## 2026-12-01 — docs, marketing content and console routes

Closed from the list above:

- **Docs render `docs/*.md`.** `site/lib/docs.ts` parses the seventeen repository docs into
  slugs, lede, TOC and prev/next; `app/(site)/docs/[slug]` is the only doc route. The
  hand-written copies were deleted. Thirteen retired slugs get meta-refresh stubs from
  `scripts/postbuild.mjs`. `llms.txt` and `docs/assets` are copied by `prepare-docs.mjs`.
- **Marketing brought to v0.8.0.** Homepage gained Problem, Use Cases, Open Source and the
  feature-card links into product pages; hero and metadata mention dollar budgets, priority
  admission and the spend ledger. Integrations no longer says Prometheus/OTel are absent.
- **Navigation and footer.** Resources mega menu is three columns including Security,
  Architecture and Benchmarks; footer columns updated and a theme control added.
- **Console.** Five routes added — Live traces (deterministic replay), Concurrency (priority
  gate), Observability (the real `backstop_*` surface), Alerts (the six shipped rules) and
  Integrations (support matrix). Requests gained search, filters, sorting, selection detail
  and URL-synced state.
- **Documents.** `COMPONENT_INVENTORY.md` written; TEST_REPORT, KNOWN_LIMITATIONS,
  ARCHITECTURE and DESIGN corrected where they described a different build.

Gate for this entry: `npm run build` exit 0 (53 content pages + 13 redirect stubs + 404),
`verify-web.py` PASS 51 routes.

Still open: playground Run/Pause/Replay/export/URL state and provider failure rate; token
roles (focus ring, marketing `--warning`, dark violet solid, primary foreground) and the
duplicated token block near `globals.css:1635`; automated contrast check.
