# Backstop Web Architecture

## Shape

One Next.js App Router application with `output: "export"`, deployed as static files.
There is no web server at runtime: every page is prerendered HTML, and interactivity is
limited to client islands.

```
site/                          one Next.js app, static export
├── app/
│   ├── (site)/                public shell: nav + footer
│   │   ├── page.tsx           landing
│   │   ├── product/[slug]/    capability pages (5)
│   │   ├── solutions/[slug]/  use-case pages (4)
│   │   ├── docs/[slug]/       rendered from repo-root docs/*.md
│   │   ├── guardrails/ runtime/   existing demos
│   │   └── integrations/ benchmarks/ security/ architecture/ ...
│   ├── (app)/                 console shell: sidebar + topbar
│   │   ├── dashboard/         15 read-only views
│   │   └── playground/        deterministic simulator
│   ├── app-theme.css          console scope palettes and components
│   ├── globals.css            marketing/docs tokens and components
│   └── sitemap.ts robots.ts   generated from lib/routes.ts
├── components/
│   ├── site/                  marketing + docs components (server by default)
│   └── app/                   console shell, tables, charts, explorer
├── lib/
│   ├── content.ts             facts, product copy, install commands
│   ├── ecosystem.ts           capability + solution page content
│   ├── docs.ts                docs/*.md loader, TOC, retired-route list
│   ├── routes.ts              single source of truth for published routes
│   ├── simulation.ts          pure deterministic token-budget simulation
│   ├── telemetry.ts           TelemetryAdapter + simulated adapter
│   └── theme.ts site.ts ...   theme bootstrap and URL helpers
├── src/
│   ├── scenes/                guardrail demo scenes (client)
│   └── vendor/stageshow/      vendored scene runtime
├── scripts/
│   ├── verify-web.py          Playwright verification harness
│   ├── prepare-docs.mjs       copies docs assets + llms.txt into public/
│   └── postbuild.mjs          canonical tags, retired-doc stubs, .nojekyll
└── legacy/                    original Blume export (reference only, not built)
```

The repository root also ships the Python/TypeScript runtime and `docs/*.md`, which the
site renders directly rather than restating in hand-written pages.

## Rendering and data boundaries

- Marketing, product, solution, docs and dashboard pages are server components. They read
  typed content from `lib/` at build time.
- Client islands: navigation (menus, drawer), guardrail scenes, code copy buttons, the
  playground simulator, dashboard filters/tables, the theme toggle.
- No client fetch of secrets. No API keys, tokens or endpoints are embedded.
- Dashboard data comes from `TelemetryAdapter`. Only `simulatedAdapter` exists; it
  generates a fixed, labeled dataset at build/runtime. A future hosted deployment can
  provide a live adapter without changing page components.
- Playground results come from `lib/simulation.ts`, a pure deterministic function. It is
  labeled as a simulation everywhere it appears.

## Navigation

- `components/site/Nav.tsx` owns header behavior: always visible near the top, hides on
  scroll down, returns on scroll up. No scroll-progress indicator. Hover-opened mega menus
  with click and keyboard fallback; `data-hidden` / `data-scrolled` drive the CSS.
- Menu content lives in `components/site/MegaMenu.tsx` and must link only to published
  routes.
- `lib/routes.ts` is the manifest consumed by `app/sitemap.ts` and by the verification
  harness (through `sitemap.xml`), preventing route drift. Docs routes are derived from
  `docs/*.md` through `lib/docs.ts`.
- Footer is the preserved legacy structure with updated links, plus the theme control.

## Styling

- Two global stylesheets, one per scope. `app/globals.css` defines the marketing and docs
  tokens (light `:root`, dark `:root[data-theme="dark"]`) and their components.
  `app/app-theme.css` defines the console palette inside `.app-theme` — a separate,
  deliberate scheme — and every `.app-*` component. The two do not share color values;
  they share type and spacing conventions.
- The theme attribute is set before paint by the layout script, so no media query
  duplicates a palette. System mode follows `prefers-color-scheme` until the user picks.
- No CSS-in-JS, no Tailwind, no runtime style engine. Class names are semantic
  (`.feature`, `.page-hero`, `.app-kpi`) and scoped by block.
- Responsive breakpoints: 1180, 1080, 980, 760, 620, 460.

## Verification

- `scripts/verify-web.py` (Playwright, Python binding, system-installed) reads
  `sitemap.xml`, opens every route cold, and asserts: 200, non-404 title, no console
  errors, no horizontal overflow at 1440 and 390, headings visible in light and dark,
  menu keyboard behavior, and reduced-motion visibility.
- Visual review uses screenshots captured to `/tmp/backstop-qa/`; they are not committed.
- `npm run build` is the type check and static export gate.

## Explicit non-goals

- No monorepo, no pnpm workspace: one app already contains marketing, docs, playground and
  dashboard; splitting would duplicate tokens and navigation with no runtime benefit.
- No Astro/Vite migration: the Next.js static export is shipped, verified and supports
  every required surface. The brief permits adapting the preferred stack to the existing
  repository.
- No Storybook: component states are exercised through Playwright assertions and visual
  screenshots in this single-repo context.
- No real authentication or backend control plane: the dashboard is read-only and clearly
  simulated until a supported telemetry API exists.
