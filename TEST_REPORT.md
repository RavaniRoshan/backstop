# Test Report

All results below were produced in this workspace on 2026-12-01 against `web/dist`
served by `python3 -m http.server 3002`. Local-only numbers, not field data.

## Build

```
cd web
pnpm build
```

- `prepare-content.mjs`: 17 docs copied from `docs/*.md`, repo links rewritten, duplicate
  H1s stripped.
- Astro: **36 page(s) built in 9.68s**, including `/docs/**` (18), `/api/docs/pages/*`
  JSON, OG images and the 404 page.
- Vite console: **16 HTML entries** built in 713 ms. Largest console chunk
  `main-*.js` 547.77 kB (175.28 kB gzip); page chunks 0.06–121.15 kB
  (`requests` 121.15 / 37.65 gzip, `analytics` 55.78 / 24.00 gzip,
  `playground` 12.35 / 4.26 gzip, `settings` 5.94 / 2.27 gzip).
- `compose.mjs`: merged both dists into `web/dist`.
- Exit code 0.

Known warning: `@vitejs/plugin-react@6.3.0` peer range for `oxc-transform-react`
(`>=0.152 <0.157`) against resolved `0.145.0`. Build and hydration unaffected. Vite also
warns that the shared console entry exceeds its 500 kB notice threshold; that entry now
carries the Base UI dialog, cmdk, sonner and Motion layer used by every view. It is
accepted for a `noindex` console and recorded in `KNOWN_LIMITATIONS.md`.

## Route and link verification

```
cd web
pnpm verify
```

```
[verify] 51 pages in dist/
[verify] 34 required routes
[verify] all required routes present and internal links resolve
```

`scripts/verify.mjs` asserts every required route has an `index.html`, every static page
contains `<main id="content">` (console shells use `id="root"` and are exempt), and every
internal `href` resolves to a file or directory index in the output.

## Interaction smoke (Playwright Chromium, 1360×900 and 390×844)

Scripted browser pass against the built output, then screenshot review. Assertions:

| Check | Result |
|---|---|
| Settings switches | 2 Base UI switches render; toggling sets `data-density="compact"` and `data-motion="reduced"` on `<html>`. |
| Requests explorer | 12 fixture rows; provider filter narrows to 3 (Anthropic); column sort and URL sync retained. |
| Analytics chart | 1 uPlot canvas; series redraws on theme change; right edge label (`22:00`) no longer clipped. |
| Command palette | Cmd/Ctrl+K opens; topbar trigger opens; filtering `budget` reduces to Budgets; Enter navigates; Escape closes. |
| Toast | Clearing filters raises “Filters cleared / Showing the full fixture window.”; no stray close control. |
| Console pages | No page errors at 390×844 for settings, requests, analytics, palette; dark palette correct at 1360. |

## Visual QA

Screenshots captured with Playwright Chromium (`chromium-1234`) at 1440×1000 and
390×844, light and dark color schemes, then inspected:

| Surface | Result |
|---|---|
| `/` hero, light + dark | Two-column hero, terminal card and runtime panel render; violet palette intact; no overflow. |
| Mega menu, hover on Product | Opens on hover without click; four columns; closes on mouse-out. |
| `/product/budget-enforcement/` | Editorial hero, stat strip, code block with copy control. |
| `/docs/` | Blume shell; duplicate title fixed (title now printed once). |
| `/dashboard/` light + dark | Sidebar, KPI row, allowed/blocked chart, budget meters, enforcement events; "Simulated data" chip visible. |
| `/dashboard/requests/` light + dark | TanStack table, provider select popup right-aligned under its trigger, filters and detail panel render. |
| `/dashboard/analytics/` light + dark | uPlot area chart with axis labels, legend and textual reading panel. |
| `/dashboard/settings/` light + dark | Console behavior panel; olive switches in checked state; compact rows. |
| Command palette, light + dark | Grouped routes, search filtering, lime selected row in dark. |
| `/playground/` | Controls, KPIs, utilization, breaker state, decision log, generated config; export toast. |
| Footer, light + dark | Legacy structure preserved: brand block, four link columns, license line, version, theme control, outsize wordmark. |
| 390 px home + console | Nav collapses to hamburger, hero stacks, console drawer opens, no horizontal scroll. |

## Local performance (homepage, 1440)

| Scheme | LCP | CLS | TTFB |
|---|---|---|---|
| Light | 372 ms | 0.0001 | 7 ms |
| Dark | 300 ms | 0.0001 | 2 ms |

Served from a local static server with no network latency; treat as a lower bound.

## What is not tested

- No unit-test runner exists in the repository; simulation helpers are exercised through
  the rendered playground only.
- No automated accessibility or contrast audit (axe/Pa11y). Keyboard menu and palette
  behavior, reduced-motion fallbacks and heading structure were reviewed manually.
- No visual-regression pixel diff; screenshots are reviewed by eye.
- No cross-browser matrix beyond Chromium.
- No field Core Web Vitals.
- Console settings preferences and toasts are session-only; persistence is out of scope
  and labeled as such in the UI.
