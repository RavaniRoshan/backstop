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
| pnpm workspaces | **Adopted** | `web/` holds two apps and three shared packages. One lockfile, one install, explicit package boundaries. |
| Next.js | **Replaced** | The previous `site/` app was a Next static export. It is removed in the consolidation commit; the Astro + Vite split carries the same routes and design with a lighter marketing bundle. |
| Storybook | **Deferred** | Component states are exercised by `scripts/verify.mjs`, a Playwright browser smoke pass and screenshot review. A second build pipeline is not justified for this surface count. |

## Marketing design system and styling

| Candidate | Decision | Reason |
|---|---|---|
| Tailwind CSS v4 | **Installed, docs-only** | Blume's generated documentation CSS imports Tailwind and its typography plugin. Product components use semantic token classes; no utility strings are written by hand. |
| shadcn/create, Tweakcn, Open Props, Radix Colors | **Not used** | The palette is fixed and encoded in `packages/tokens`. External theme generators would overwrite it. |

## Console application libraries (adopted this phase)

These run only in `apps/console`. The marketing site and docs do not import them, so their
weight never reaches the public pages.

| Package | Version | Surface it powers | Why it was adopted |
|---|---|---|---|
| `@base-ui-components/react` | 1.0.0-rc.0 | Command palette dialog, Requests provider `Select`, Settings `Switch` | Accessible primitives with real focus management, portal positioning and keyboard behavior, styled by Backstop tokens rather than shipping a theme. Imported per-primitive (`/dialog`, `/select`, `/switch`) so unused parts are not bundled. |
| `@tanstack/react-table` | 8.21.3 | `RequestsExplorer` | Headless sorting, column filters and global filtering with stable row identity. **v9 was rejected**: its API no longer exposes `useReactTable`, and rewriting the explorer for an unreleased surface bought nothing. |
| `cmdk` | 1.1.1 | Command palette search | Fuzzy filtering, keyboard selection and empty states without hand-writing an ARIA combobox over the route list. |
| `sonner` | 2.0.8 | Filter reset, playground export, trace replay | One accessible live-region toast surface with stacking, dismissal and theming, instead of per-page inline notices. |
| `motion` (`motion/react`) | 14.14.0 | Console page transition, palette/dialog motion | Small declarative API with `useReducedMotion`; only the console imports it. Marketing reveals keep GSAP, so there is no second motion engine on the public site. |
| `uplot` | 1.6.32 | Analytics request-volume chart | Time-series canvas chart that reads its colors from the live token sheet and rebuilds on theme change; ~40 kB instead of a full charting framework. Supersedes the inline SVG `RequestChart`, which is removed. |

Component *registries* remain uninvolved. **coss UI, ReUI, Facade UI, HeroUI, Kibo UI,
Dice UI, VinUI and Dashral** were studied for pattern and composition ideas (settings
rows, filter bars, palette layout, table toolbars) but not installed: they ship
Tailwind/shadcn token systems that would fork the CSS token foundation this project is
built on. The console keeps Backstop's own token classes and borrows only the interaction
grammar.

## Icons and type

| Candidate | Decision | Reason |
|---|---|---|
| Hugeicons Free | **Adopted** | `packages/icons` re-exports only the glyphs the site and console use, from `@hugeicons/core-free-icons` + `@hugeicons/react`. One stroke family across both apps. |
| Simple Icons | **Not adopted** | Integration names are set in text and icon marks; provider logos would imply endorsement and add trademark obligations. |
| Lucide | **Vendor-only** | Required inside `src/scenes/*` and `src/vendor/stageshow` where the repo's pre-existing scene code already used it. Not imported by any new marketing or console component. |
| Hubot Sans, Geist, Geist Mono | **Adopted** | `packages/typography` self-hosts all three through Fontsource variable packages: Hubot Sans for headings, Geist for interface, Geist Mono for code and technical labels. |

## Data and charts not adopted

| Candidate | Decision | Reason |
|---|---|---|
| TanStack Query | **Not adopted** | No server state: the console reads a deterministic fixture synchronously at module load. |
| TanStack Virtual | **Not adopted** | The request fixture is a few dozen rows; the table renders them all. Virtualisation returns when a live telemetry feed lands. |
| Tremor / Apache ECharts | **Not adopted** | uPlot covers the only high-frequency series. Tremor would bring a second chart token system; ECharts is far larger than the need. |
| React Flow | **Not adopted** | Agent topology is illustrated with static SVG/CSS; an interactive graph editor is not a supported feature. |
| xterm.js | **Not adopted** | No terminal emulation is required; command blocks are static with copy controls. |
| Shiki | **Via Blume** | Documentation code blocks are highlighted by Blume's Shiki configuration (github-light / github-dark). Marketing code blocks remain token-styled CSS. |

## Python runtime extras

| Package | Decision | Reason |
|---|---|---|
| `openai-agents` (`>=0.26.2,<0.27`) | **Adopted, optional extra `[agents]`** | The OpenAI Agents SDK takes an `AsyncOpenAI` client as an argument, so guarding its model calls needs no new enforcement code — only a thin adapter (`backstop.adapters.openai_agents`) that wraps the client and labels the run. Adopted because two public SDK discussions name per-run budgets as the missing control, and because a framework recipe is worthless if it has never run. Tested offline against 0.26.2 in `tests/test_openai_agents_adapter.py`; the extra pins the 0.26 line, and no other version is claimed. Rejected alternative: a first-class Runner integration — the SDK exposes no hook that runs before a model call, and wrapping the client is the narrower, verifiable seam. |

## Verification

| Candidate | Decision | Reason |
|---|---|---|
| Playwright (Python binding / cached Chromium) | **Used for QA only** | Interaction smoke scripts (palette, select, switches, chart, toasts, mobile, dark) run against the local build. No Playwright package is added to the workspace. |
| `scripts/verify.mjs` | **Adopted** | Route completeness, internal-link resolution and static `<main>` checks over `web/dist`. Runs in Node with no extra dependency. |
| Vitest / Jest | **Not adopted** | There is no unit-test runner in the repository. Pure helpers are exercised through the rendered UI and the browser smoke pass. |

## Known toolchain warning

- `@vitejs/plugin-react@6.3.0` declares a peer range for `oxc-transform-react`
  (`>=0.152 <0.157`) while the resolved version is `0.145.0`. pnpm prints a peer warning;
  builds and hydration are unaffected, and the console ships successfully. Revisit when
  the plugin's peer range and the resolved OXC version converge.
