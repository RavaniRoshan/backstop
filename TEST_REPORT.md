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
- Astro: **36 page(s) built in 10.21s**, including `/docs/**` (18), `/api/docs/pages/*`
  JSON, OG images and the 404 page.
- Vite console: **16 HTML entries** built in 430 ms. Largest console chunk
  `main-*.js` 255 kB (80.5 kB gzip); page chunks 0.4–12.2 kB.
- `compose.mjs`: merged both dists into `web/dist`.
- Exit code 0.

Known warning: `@vitejs/plugin-react@6.3.0` peer range for `oxc-transform-react`
(`>=0.152 <0.157`) against resolved `0.145.0`. Build and hydration unaffected.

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
| `/dashboard/requests/` | Explorer table renders with filters and detail panel. |
| `/playground/` | Controls, KPIs, utilization, breaker state, decision log, generated config. |
| Footer, light + dark | Legacy structure preserved: brand block, four link columns, license line, version, theme control, outsize wordmark. |
| 390 px home | Nav collapses to hamburger, hero stacks, no horizontal scroll. |

## Local performance (homepage, 1440)

| Scheme | LCP | CLS | TTFB |
|---|---|---|---|
| Light | 372 ms | 0.0001 | 7 ms |
| Dark | 300 ms | 0.0001 | 2 ms |

Served from a local static server with no network latency; treat as a lower bound.

## What is not tested

- No unit-test runner exists in the repository; simulation helpers are exercised through
  the rendered playground only.
- No automated accessibility or contrast audit (axe/Pa11y). Keyboard menu behavior,
  reduced-motion fallbacks and heading structure were reviewed manually.
- No visual-regression pixel diff; screenshots are reviewed by eye.
- No cross-browser matrix beyond Chromium.
- No field Core Web Vitals.
