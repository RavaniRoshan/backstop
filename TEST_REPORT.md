# Test Report

Environment: Linux, Node 24, Next.js 16.4.6, Chromium 1234 via Python Playwright.
Static export served at `http://localhost:3001` from `out/`.

## Baseline before ecosystem expansion

| Check | Command | Result |
|---|---|---|
| Type check + static export | `npm run build` | PASS — 11 routes emitted |
| Horizontal overflow 1440 / 1024 / 768 / 390 | Playwright | PASS — 0 px on all |
| Mega menus hover open + switch | Playwright | PASS — panel top 64px, full width |
| Escape closes menu, focus returns to trigger | Playwright | PASS |
| Outside click closes menu | Playwright | PASS |
| Menu link navigates and closes panel | Playwright | PASS — `/docs/architecture/` |
| Guardrail replay button | Playwright | PASS — scene restarts |
| Console errors | Playwright | NONE |
| Theme rendering light/dark | Screenshot review | PASS on home, guardrails, docs |

## Current run — 2026-12-01

Executed on the final tree. `out/` served from `http://localhost:3001`.

| Check | Command | Result |
|---|---|---|
| Type check + static export | `npm run build` | PASS — exit 0, 53 content pages + 13 retired-doc stubs + 404 |
| Route manifest ↔ sitemap consistency | `sitemap.xml` vs `publishedRoutes` | PASS — 51 routes, all emitted |
| Every published route returns 200, real title, no console error | `python3 scripts/verify-web.py` | PASS — 51 routes |
| No horizontal overflow per route at 1440 / 390 | harness | PASS |
| Light/dark visible headings per route | harness | PASS |
| Reduced-motion reveal visibility | harness | PASS |
| Keyboard menu behavior | harness | PASS — hover open, Escape close, focus return |
| Docs render from `docs/*.md` | screenshot review | PASS — 18 doc routes, TOC, tables, pager |
| Retired doc URLs redirect | `postbuild.mjs` stubs | PASS — 13 meta-refresh stubs |
| Placeholder scan | `rg -n "TBD\|TODO\|Lorem ipsum" app components lib` | PASS — no matches |
| Dashboard console routes (15) | screenshot review, both themes | PASS — Simulated chip on every data view |

The current-run table above supersedes the baseline below. The baseline is kept to record
what was verified before the ecosystem expansion.

## How to reproduce

```bash
cd site
npm run build
# serve out/ on port 3001 (any static server)
python3 scripts/verify-web.py
```

`verify-web.py` needs Chromium; set `CHROME_PATH` when the default cache path differs.

Screenshots from manual review are written to `/tmp/backstop-qa/` and are not part of
the repository.

## 2026-12-01 — product and solution routes

- `npm run build`: exit 0, 20 static pages including 5 `/product/*` and 4
  `/solutions/*` routes generated from `generateStaticParams`.
- `python3 scripts/verify-web.py --only /product`: PASS 5 routes.
- `python3 scripts/verify-web.py --only /solutions`: PASS 4 routes.
- Checks exercised: exported `index.html`, HTTP 200, title and meta description, exactly
  one `h1`, no console errors, no horizontal overflow at 1440/768/390, dark render, hover
  mega-menu plus Escape focus return, reduced-motion reveal opacity.
- Observed transient: the first harness run immediately after a build reported a Nav
  hydration mismatch against the previous HTML; an immediate rerun passed and the
  condition did not recur on two later builds. Treat as a local rebuild race, not shipped
  behavior.
- Visual review: screenshots at `/tmp/backstop-qa/` for one product page (light, dark,
  mobile) and one solution page (light, mobile), plus the product mega menu and footer.
  Heading hierarchy, hairline rhythm, sticky aside and scenario card render as designed.

## 2026-12-01 — runtime console

- Route split: `app/(site)` keeps marketing/docs chrome; `app/(app)` owns the console
  shell and `.app-theme`. `/dashboard` renders with no site nav or footer.
- `npm run build`: exit 0, 30 static pages, 10 `/dashboard/*` routes.
- `python3 scripts/verify-web.py --only /dashboard`: PASS 10 routes.
- `--only /product`: PASS 5; `--only /solutions`: PASS 4; `--only /runtime`: PASS 1;
  `--only /guardrails`: PASS 1.
- Checks exercised per route: exported `index.html`, HTTP 200, title and meta description,
  exactly one `h1`, no console errors, no horizontal overflow at 1440/768/390, dark
  render, hover mega-menu plus Escape focus return, reduced-motion reveal opacity. The
  harness also asserts a visible "Simulated" label on every `/dashboard` route.
- Visual review: `/tmp/backstop-qa/dash-*.png` at 1440 light, 1440 dark and 390 light.
  Confirmed lime-on-charcoal dark console, warm off-white light console, sidebar active
  state, stacked bar chart, meter colors, table density, mobile drawer header.
- Incident: port 3001 was serving a stale `next-server` process that still applied the
  old site chrome to `/dashboard`; screenshots exposed it. Replaced with a static server
  over the current `out/`, then re-ran the harness and screenshots. No build defect.
- Fixed during review: analytics 30-day buckets were labeled daily but are weekly; page
  blocks had no rhythm after bare panels (added `.app-page > * + *` spacing).

## 2026-12-01 — playground

- `npm run build`: exit 0; `/playground` emitted inside the console scope.
- `python3 scripts/verify-web.py --only /playground`: PASS 1 route (exported HTML,
  HTTP 200, title/meta, one `h1`, visible "Simulated", no console errors, no overflow
  at 1440/768/390, dark render, reduced-motion reveal).
- Interaction test via Playwright: preset buttons switch configuration and results;
  keyboard arrows move a range input and re-run the model; Reset restores the default
  preset.
  - Default "Runaway loop": allowed 4, queued 21, blocked 35, circuit open 0, breaker
    closed.
  - "Provider outage": allowed 6, queued 0, blocked 0, circuit open 42, breaker open.
  - Reset returns to the default numbers.
- Bug found and fixed during review: the first failure model reset the consecutive
  counter between periodic failures, so the breaker could never reach its threshold.
  Replaced with a persistent outage ("every call from N on fails"), which makes the
  documented closed→open transition observable and deterministic.
- Visual review: `/tmp/backstop-qa/play-*.png` at 1440 light/dark and 390 light.
  Controls, KPIs, meter, breaker pill, decision log, snippet and limitation note render
  correctly in the console palette.

## 2026-12-01 — stack marquee

- New homepage section between Quickstart and Resources: two marquee rows moving in
  opposite directions, each 30 tiles (two mirrored 15-tile halves), square 56px tiles
  (46px below 640px), edge mask, hover pause.
- Motion test via Playwright: computed `transform` on the track changed between two
  samples 1.2s apart in both color schemes (`matrix(... -40.12 ...)` →
  `matrix(... -67.49 ...)`), confirming the CSS animation runs.
- Full harness (`python3 scripts/verify-web.py`): 26 exported routes PASS at
  1440/768/390, both schemes, no overflow, no console errors; 20 failures are all
  "missing exported index.html" for routes not yet implemented (`/integrations`,
  `/benchmarks`, `/security`, `/architecture`, `/get-started`, and 15 docs pages).
- Visual review: `/tmp/backstop-qa/stack-{light,dark}-1440.png` and
  `stack-light-390.png`. Light panel uses the pale violet wash; dark panel stays near
  black with a violet bloom on the right, matching the reference composition without
  copying its brand.
- Content guard: only Python, TypeScript, OpenAI, Anthropic and Redis appear; no
  observability or framework logos are claimed.

## 2026-12-01 — marketing routes 7–8

- `npm run build`: exit 0; 51 static pages.
- New routes: `/integrations`, `/benchmarks`, `/security`, `/architecture`,
  `/get-started`. Each exports `out/<path>/index.html` with one `h1` (from `PageHero`),
  its own title and a meta description.
- `python3 scripts/verify-web.py --only /integrations|/benchmarks|/security|/architecture|/get-started`:
  PASS 1 route each.
- Content guard: the support matrix lists only OpenAI, Anthropic, the TypeScript npm
  port, optional Redis and optional proxy mode. Benchmarks quote the committed
  2026-10-20 snapshot (0.0972 / 0.1012 ms p50, 0.1318 / 0.1105 ms p99, 2,000 requests
  per case) and label `error-storm` / `budget-hit` as indicative. Security states the
  absence of a hosted control plane, certifications, audit storage and exporter
  integrations.
- Visual review (`/tmp/backstop-qa/final-*.png`, 1440 light and dark): hero, metric
  row, support table, transport split, caveat list and CTA match the product page
  rhythm. One fix during review: the architecture flow was an orphaned strip, so it now
  sits under a "Request path" eyebrow with a one-line caption.

## 2026-12-01 — documentation expansion

- 15 new docs routes plus `public/llms.txt`; 18 docs routes total.
- `python3 scripts/verify-web.py`: PASS 46 routes (every sitemap URL).
- Sidebar: four groups (Start, Enforcement, Integration, Reference); the desktop rail
  caps at the viewport and scrolls, and the mobile breakpoint keeps the wrapped link
  list.
- Visual review (`/tmp/backstop-qa/docs-*.png`, concepts light, installation 390):
  tables, code blocks, `doc-flow`, previous/next cards and the active pill render
  correctly; no overflow at 390.
- Content guard: pages only restate facts present in the repo docs and `lib/content.ts`
  (versions, `BackstopConfig` fields, error type, provider ranges, Redis/proxy options).
  No environment-variable names, exporter names or commands were invented.

## 2026-12-01 — theme control

- `npm run build`: exit 0; harness PASS 46 routes in both emulated schemes.
- Playwright interaction test (`/tmp/backstop-qa/theme-check.py`):
  - Light OS, no storage: `data-theme=light`, `data-theme-mode=system`.
  - Click: `dark`, stored `dark`; reload keeps `dark` before first paint.
  - Second click: back to `system`, storage cleared, resolves to light.
  - Dark OS, system: resolves dark; click gives explicit `light`; next click `dark`.
  - `/dashboard/` follows the same attribute and now carries the toggle in the topbar.
- No-flash: with stored `light` under a dark OS, `document.documentElement` already has
  `data-theme="light"` at `domcontentloaded`.

## 2026-12-01 — accessibility and local performance spot check

- Route: `/` at 1440px, dark scheme, localhost static export.
- Local paint metrics: LCP **408 ms**, CLS **0**. These are localhost numbers from one
  run, not field data; no claim is made about real-world Web Vitals.
- Keyboard: first Tab lands on the "Skip to content" link; Enter moves `location.hash`
  to `#content`; the focus ring renders `solid 2px`.
- DOM audit: no buttons without an accessible name, no `<img>` without `alt`, zero
  console errors.
- Harness re-run on the final tree: `npm run build` exit 0, `verify-web.py` PASS 46
  routes.
