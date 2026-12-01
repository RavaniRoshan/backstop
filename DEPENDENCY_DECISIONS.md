# Dependency and Stack Decisions

The brief lists a preferred stack. Every item was weighed against what this repository
already ships, what static export can support, and what the product actually needs.
Nothing is installed unless a task requires it.

## Framework and build

| Candidate | Decision | Reason |
|---|---|---|
| Astro marketing app | Rejected | The existing Next.js app already prerenders every route (`output: "export"`), passes builds, and supports the whole IA. Migration would discard working code and design work with no user-visible gain. The brief allows adapting the stack to the repository. |
| React + Vite app | Rejected | Same as above; Next App Router covers marketing, docs, playground and dashboard in one tree. |
| Vite monorepo / pnpm workspaces | Rejected | One app, one token set, one navigation. A workspace would duplicate config and add install/runtime complexity without a second deployable. |
| Blume documentation | Replaced | The original export's docs shell is rebuilt in the same Next.js app so docs share tokens and navigation. |
| Storybook | Deferred | Playwright assertions plus screenshots cover the component states this project ships. Storybook would add a second build pipeline. |

## UI foundations

| Candidate | Decision | Reason |
|---|---|---|
| Base UI primitives | Not adopted yet | The interactive surfaces are menus, tabs, switches, tables and a simulator. These are implemented with native elements and a small amount of state; introducing a component runtime now would add bundle weight. Revisit if dialog/combobox complexity grows. |
| coss UI / ReUI / Facade UI / HeroUI / Kibo / Dice / VinUI / Dashral | Not adopted | Their components assume Tailwind and their own token systems, which would fork the established CSS token foundation. Patterns are studied, not copied. |
| shadcn CLI v4 | Not used | Same token/Tailwind conflict; no component is generated wholesale. |
| Tailwind CSS v4 | Rejected | The shipped design system is semantic CSS custom properties. Adding Tailwind would create two styling paths. |
| Tweakcn / shadcn create / Open Props | Not used | Palette is fixed and already encoded; external theme generators would overwrite it. |

## Motion and graphics

| Candidate | Decision | Reason |
|---|---|---|
| Motion (Framer Motion) | Not added | GSAP, CSS transitions and the vendored stageshow runtime already cover scene playback and reveals. A second animation engine would duplicate duties. |
| Paper Shaders / OGL / Three.js / R3F | Not added | The identity uses the supplied moonscape imagery and vector scenes; GPU shaders would raise bundle and battery cost without product meaning. |
| Lenis | Kept | Already integrated with reduced-motion handling. |
| GSAP | Kept | Used by the reveal system; license noted in `LICENSE_AUDIT.md`. |
| stageshow (vendored) | Kept | Powers the guardrail scenes; license files preserved under `src/vendor/stageshow/`. |

## Data, charts, tables

| Candidate | Decision | Reason |
|---|---|---|
| TanStack Query | Not needed | Static export has no server state layer; the dashboard adapter is synchronous and build-time. |
| TanStack Table / Virtual | Not adopted | Dashboard tables are small, fixed simulated datasets with client-side filtering. Virtualisation would add a dependency for no measurable need. Revisit if real telemetry volume demands it. |
| Tremor / uPlot / ECharts | Not adopted | Dashboard and playground charts are inline SVG from deterministic data. A chart library would inflate the static bundle for a handful of series. |
| React Flow | Not adopted | Agent topology is illustrated with static SVG/CSS diagrams; an interactive graph editor is not a supported feature. |
| cmdk | Deferred | Documentation search is a lightweight client-side filter over the docs manifest; a command palette can be layered onto it later if navigation grows. |
| Sonner | Not adopted | Notifications are not part of the static marketing/docs experience; the playground reports inline. |
| xterm.js | Not adopted | No terminal emulation is required; code blocks are static with copy controls. |
| Shiki | Not adopted | Existing code block styling is token-based CSS with manual highlighting in scene demos; adding a WASM highlighter would dominate the marketing bundle. |
| Simple Icons | Not adopted | Integrations are named in text with Lucide marks; provider logos would imply endorsement and add trademark obligations. |

## Verification

| Candidate | Decision | Reason |
|---|---|---|
| Playwright (Node) | Not installed | The environment already has Playwright with Chromium via the Python binding at the standard browser cache path. `scripts/verify-web.py` uses it without adding a package or downloading a second browser. If a Node-native harness is required later, it can wrap the same assertions. |
| Vitest / Jest | Not adopted | There is no unit-test runner in the repository. Simulation and content invariants are asserted through the Playwright harness against the rendered UI, which also proves the copy and controls match. |

## Fonts and icons

| Candidate | Decision | Reason |
|---|---|---|
| Hubot Sans headings | Not adopted | The established Inter Tight heading system is approved and already shipped; swapping faces would restyle every page and invalidate the visual baseline. Documented as a deliberate deviation. |
| Geist Sans | Not adopted | Inter Tight is the approved interface face. |
| Geist Mono | Kept | Already used for code and technical labels via `@fontsource-variable/geist-mono`. |
| Hugeicons | Not adopted | Lucide is already installed, consistently weighted, and used throughout. Mixing families would break icon consistency. |
| Lucide | Kept | ISC licensed, tree-shakeable, already in use. |
