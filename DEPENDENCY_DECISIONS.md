# Dependency and Stack Decisions

The brief lists a preferred stack. Each item was weighed against what the product needs,
what a static build can support, and whether the dependency earns its bytes. Nothing is
installed that no shipped surface imports.

## Framework and build

| Candidate | Decision | Reason |
|---|---|---|
| Astro marketing app | **Adopted** | `apps/site` renders every marketing, product, solution and utility route as static HTML, with React islands only where interaction is required. It is the smallest runtime for a content-led site. |
| Blume documentation | **Adopted** | The repository already used Blume; `apps/site` keeps it as the docs integration (`/docs/**`, search, TOC, pager, copy-as-markdown, `llms.txt`). Docs content is generated from the repo's own `docs/*.md`. |
| React + Vite app | **Adopted** | `apps/console` is a Vite multi-page app. The dashboard and playground need client state and URL-synced filters; a static shell per view keeps each console page small. |
| pnpm workspaces | **Adopted** | `web/` holds two apps and four shared packages. One lockfile, one install, explicit package boundaries. |
| Next.js | **Replaced** | The previous `site/` app was a Next static export. It is removed in the consolidation commit; the Astro + Vite split carries the same routes and design with a lighter marketing bundle. |
| Storybook | **Deferred** | Component states are exercised by `scripts/verify.mjs` plus screenshot review. A second build pipeline is not justified for this surface count. |

## Design system and styling

| Candidate | Decision | Reason |
|---|---|---|
| Tailwind CSS v4 | **Installed, docs-only** | Blume's generated documentation CSS imports Tailwind and its typography plugin. Product components use semantic token classes; no utility strings are written by hand. |
| shadcn/create, Tweakcn, Open Props, Radix Colors | **Not used** | The palette is fixed and encoded in `packages/tokens`. External theme generators would overwrite it. |
| Base UI | **Evaluated, not shipped** | The interactive surfaces are menus, tabs, switches, tables and a simulator, all served by native elements plus small state. Base UI was prototyped during scaffolding; the package was removed once no surface imported it, to avoid a second interaction foundation. |
| coss UI / ReUI / Facade UI / HeroUI / Kibo / Dice / VinUI / Dashral | **Not adopted** | Their components assume Tailwind and their own token systems, which would fork the CSS token foundation. Patterns were studied, not copied. |
| Motion (`motion/react`) | **Re-evaluated, removed** | A token module was scaffolded (`duration`, `ease`, `fadeUp`). No shipped surface imported it: reveals use GSAP, menus use CSS transitions, and the console uses CSS keyframes. The unused package and dependency were removed rather than shipped. Motion tokens survive as CSS variables in `packages/tokens`. |
| GSAP | **Kept** | Used by the vendored stageshow runtime and the site reveal wrapper. License noted in `LICENSE_AUDIT.md`. |
| Lenis | **Kept** | Smooth-scroll integration already in the scene runtime, with reduced-motion handling. |

## Icons and type

| Candidate | Decision | Reason |
|---|---|---|
| Hugeicons Free | **Adopted** | `packages/icons` re-exports only the glyphs the site and console use, from `@hugeicons/core-free-icons` + `@hugeicons/react`. One stroke family across both apps. |
| Simple Icons | **Not adopted** | Integration names are set in text and icon marks; provider logos would imply endorsement and add trademark obligations. |
| Lucide | **Vendor-only** | Required inside `src/scenes/*` and `src/vendor/stageshow` where the repo's pre-existing scene code already used it. Not imported by any new marketing or console component. |
| Hubot Sans, Geist, Geist Mono | **Adopted** | `packages/typography` self-hosts all three through Fontsource variable packages: Hubot Sans for headings, Geist for interface, Geist Mono for code and technical labels. |

## Data, charts, tables

| Candidate | Decision | Reason |
|---|---|---|
| TanStack Query | **Not adopted** | No server state: the console reads a deterministic fixture synchronously at module load. |
| TanStack Table / Virtual | **Not adopted** | The request explorer filters and sorts a fixed fixture of a few dozen rows. Virtualisation would add a dependency for no measurable need. Revisit when a live telemetry feed lands. |
| Tremor / uPlot / ECharts | **Not adopted** | Charts are inline SVG generated from deterministic data. A chart runtime would inflate the console bundle for a handful of series. |
| React Flow | **Not adopted** | Agent topology is illustrated with static SVG/CSS; an interactive graph editor is not a supported feature. |
| cmdk | **Deferred** | Console navigation is a 16-link sidebar; docs have Blume search. A command palette can be layered on later if navigation grows. |
| Sonner | **Not adopted** | Console actions are read-only; the playground reports inline. No toast surface exists to standardize. |
| xterm.js | **Not adopted** | No terminal emulation is required; command blocks are static with copy controls. |
| Shiki | **Via Blume** | Documentation code blocks are highlighted by Blume's Shiki configuration (github-light / github-dark). Marketing code blocks remain token-styled CSS. |

## Verification

| Candidate | Decision | Reason |
|---|---|---|
| Playwright (Python binding) | **Used for QA only** | The environment already provides Chromium in the Playwright cache. Screenshot review runs through a local script; no Node Playwright package is added to the workspace. |
| `scripts/verify.mjs` | **Adopted** | Route completeness, internal-link resolution and static `<main>` checks over `web/dist`. Runs in Node with no extra dependency. |
| Vitest / Jest | **Not adopted** | There is no unit-test runner in the repository. Pure helpers are exercised through the rendered UI and the verification script. |

## Known toolchain warning

- `@vitejs/plugin-react@6.3.0` declares a peer range for `oxc-transform-react`
  (`>=0.152 <0.157`) while the resolved version is `0.145.0`. pnpm prints a peer warning;
  builds and hydration are unaffected, and the console ships successfully. Revisit when
  the plugin's peer range and the resolved OXC version converge.
