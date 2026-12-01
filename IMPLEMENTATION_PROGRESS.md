# Implementation Progress

Legend: `done` = shipped and verified in this workspace; `active` = being implemented;
`pending` = not started.

## Current build — `web/` workspace

| Phase | Deliverable | Status |
|---|---|---|
| 0 | Repository and product audit | done |
| 1 | Design direction (violet marketing, lime console, two-scope tokens) | done |
| 2 | Foundation: pnpm workspace, tokens, typography, icons, theme engine | done |
| 3 | Marketing site: 36 Astro routes, nav, mega menu, footer, feature sections | done |
| 4 | Documentation: Blume at `/docs/**`, repo-sourced content, search, TOC | done |
| 5 | Onboarding + playground: `/get-started/`, deterministic simulator | done |
| 6 | Console: shell, 15 views, request explorer, charts, meters | done |
| 7 | Quality: responsive, themes, reduced motion, axe/overflow/interaction audits, link/route verification | done |
| 8 | Production readiness: compose build, preview, docs, commit | done |

Routes verified in `web/dist`: 51 pages, 34 required routes, zero broken internal links.

## What shipped

- **`web/apps/site`** — Astro 7 marketing and Blume 2 docs. Static pages for `/`,
  `/product/*` (5), `/solutions/*` (4), `/architecture/`, `/benchmarks/`,
  `/get-started/`, `/guardrails/`, `/integrations/`, `/runtime/`, `/security/`,
  `/docs/**` (18), plus 404 and API endpoints for markdown and OpenAPI.
- **`web/apps/console`** — Vite 8 MPA with 16 entry points: overview, live traces,
  requests, analytics, audit log, budgets, policies, agents, circuit breakers,
  concurrency, providers, observability, alerts, integrations, settings and playground.
- **`web/packages/tokens`** — `marketing.css` (violet identity) and `console.css`
  (`.app-theme` lime palette). Both keyed on `data-theme`; system mode follows the device.
- **`web/packages/typography`** — self-hosted Hubot Sans, Geist and Geist Mono via
  Fontsource variable packages.
- **`web/packages/icons`** — Hugeicons Free re-exports used by both apps.
- **Console interaction layer** — Base UI dialog/select/switch, cmdk command palette
  (Cmd/Ctrl+K, `/`, topbar trigger), TanStack Table v8 request explorer, uPlot analytics
  chart, sonner toasts, Motion page transition, and session-only density/reduced-motion
  preferences in Settings. All scoped to `apps/console`.
- **`web/scripts`** — `prepare-content.mjs` (docs copy, GitHub link rewrite, duplicate
  title strip), `compose.mjs` (merge both dists), `verify.mjs` (route + link audit).

## Quality audit — 2026-12-01

Full output re-audited with Playwright Chromium and axe-core 4.10.2:

- 51 routes crawled: 0 console errors, 0 horizontal overflow at 320/390/768/1024/1440/1920,
  one `<h1>` and one `<main>` per page, all images labeled, `lang` and `robots` correct.
- axe: only `.footer-signature` (decorative wordmark, WCAG 1.4.3 logo exemption) remains;
  every other rule is clean in light, dark and mobile sweeps.
- 33/33 interaction assertions pass (theme cycle and persistence, nav hide/reveal without
  a progress bar, hover mega menu, drawer, palette focus restoration, table sort, Base UI
  select keyboard, toasts, density/reduced-motion, playground URL/export, docs search and
  code copy).
- Local LCP 152–396 ms, CLS ≤ 0.0002 across sampled routes; 35 URL sitemap, 0 broken links,
  valid canonicals and JSON-LD. Details and caveats in `TEST_REPORT.md`.

## History

- The first iteration shipped a single Next.js static export inside `site/`. It verified
  but coupled marketing, docs, console and playground into one bundle and kept a second
  copy of the design system.
- The second iteration rebuilt the ecosystem under `web/` as an Astro + Vite workspace,
  ported the components and routes, preserved the approved violet and lime palettes, the
  hover mega menu, the scroll-aware nav without a progress line, and the footer structure
  the product owner asked to keep.
- Console content is a labeled deterministic fixture; the playground is a browser model.
  Nothing in the build contacts a Backstop runtime.
- The third iteration adopts the prescribed console libraries in real surfaces rather than
  prototypes: the palette, explorer, settings, analytics and feedback layer all run on
  Base UI / TanStack / cmdk / sonner / Motion / uPlot. Marketing and docs remain free of
  those dependencies.

## Open items

See `KNOWN_LIMITATIONS.md`. The substantive ones: no live telemetry backend, docs chrome
is Blume's own (vendor font/accent exception), console pages are client-rendered shells,
console settings are session-only, the console entry bundle is large because the shared
interaction layer is global, and the OXC peer warning from `@vitejs/plugin-react` remains
informational.
