# Backstop Design System

## Position

Backstop is runtime control for AI agents: budgets, breakers, admission, isolation. The
interface should read as precision infrastructure — measured, engineered, quiet. Every
section states one thing and demonstrates it.

The visual identity is already established and approved: violet on off-white in light
mode, violet on near-black in dark mode, square geometry, 1px hairlines, mono technical
labels, editorial serif-free type. This rebuild extends that system rather than replacing
it on marketing, documentation and every public page.

The runtime console is the deliberate exception. Product direction for this build is a
two-scope identity: the public site speaks in the violet brand voice, while the console
(`/dashboard/*`, `/playground/`) uses a separate industrial palette — lime signal on
charcoal — to read as an operator tool rather than a marketing surface. The palette is
scoped to `.app-theme` and never leaks into marketing or documentation. Fonts stay
shared across both scopes.

## Typography

| Role | Token | Face | Usage |
|---|---|---|---|
| Headings | `--font-heading` | Hubot Sans Variable | Page and section headings, display type |
| Interface | `--font-sans` | Geist Variable | Body copy, UI labels, controls |
| Code + technical labels | `--font-mono` | Geist Mono Variable | Code blocks, eyebrows, metrics, IDs |

All three are self-hosted through Fontsource variable packages in
`web/packages/typography`. Documentation pages render in Blume's own shell (Inter / IBM
Plex Mono); see `KNOWN_LIMITATIONS.md`.

- Headings: tight tracking (`-0.03em` to `-0.04em`), weights 500–600, no letterspacing on
  body.
- Technical labels: mono, 10–12px, uppercase, `0.08em` tracking, `--muted`.
- Metrics use tabular numerals where alignment matters (`font-variant-numeric: tabular-nums`).
- Type scale: 12 / 13 / 14 / 16 / 18 / 20 / 24 / 32 / 44 / 64 / 88, fluid with `clamp`.
- No font is loaded that is not used; fonts are self-hosted through Fontsource packages.

## Color

All color comes from `web/packages/tokens/src/marketing.css` tokens. Component CSS must not introduce hex values
except inside the isolated scene overrides already documented.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#ffffff` | `#0d0d0d` | Page background |
| `--surface` | `#f5f5f5` | `#15131b` | Inset cards, panels |
| `--surface-2` | `#efeff2` | `#1c1824` | Nested surfaces |
| `--ink` | `#0d0d0d` | `#f7f7f8` | Primary text |
| `--muted` | `#5c5c61` | `#b6b3bd` | Secondary text |
| `--muted-2` | `#6f6f76` | `#a19aab` | Tertiary labels |
| `--line` | `#e5e7eb` | `#29252f` | 1px rules, borders |
| `--line-strong` | `#d4d4d8` | `#3d3548` | Hover borders, controls |
| `--violet` | `#6c35f5` | `#a98bfa` | Links, active states, meters |
| `--violet-deep` | `#581ccb` | `#c9a8ff` | Emphasis, gradient start |
| `--violet-solid` | `#6c35f5` | `#6c35f5` | Filled violet surfaces (primary button) |
| `--primary-foreground` | `#ffffff` | `#ffffff` | Text on a filled violet surface |
| `--focus-ring` | `#6c35f5` | `#a98bfa` | Keyboard focus outline |
| `--lavender` | `#cdcefb` | `#cdcefb` | Feature island |
| `--success` | `#0f7b4f` | `#86d8ab` | Allowed, closed |
| `--warning` | `#a16207` | `#f0b37a` | Half-open, degraded, shadow mode |
| `--danger` | `#b42318` | `#f3b6a7` | Blocked, open |

Status must never be conveyed by color alone: pair with a label or icon.

## App scope — runtime console palette

`web/packages/tokens/src/console.css` remaps the same semantic token names inside `.app-theme`; every app
component consumes those tokens, so no app component hardcodes a hex value. The scope
resolves its palette from the same `data-theme` attribute as the rest of the site, so the
console follows the device preference until the visitor makes an explicit choice.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f5f5f0` | `#0c0e10` | Console background |
| `--surface` | `#ffffff` | `#181b1e` | Panels, cards |
| `--surface-2` | `#f0f1ea` | `#202428` | Nested rows, insets |
| `--ink` | `#171a18` | `#f4f4f5` | Primary text |
| `--muted` | `#656d68` | `#8b949e` | Secondary text |
| `--text-on-accent` | `#5a615b` | `#a6aeb6` | Text on `--badge-accent` washes (first-run panel) |
| `--line` | `#d6d8d2` | `#30363b` | 1px rules, borders |
| `--violet`* | `#3f6212` | `#a3e635` | Signal: active nav, bars, meters |
| `--success` | `#15803d` | `#22c55e` | Allowed, closed, operational |
| `--warning` | `#a16207` | `#eab308` | Half-open, degraded, shadows |
| `--danger` | `#b91c1c` | `#ef4444` | Blocked, open, exhausted |

\* The token keeps its brand name for compatibility with shared component CSS; inside
`.app-theme` it resolves to the console signal color, not the marketing violet.

Rules for the app scope:

- Marketing and documentation never render inside `.app-theme`; the console never uses
  marketing chrome.
- Charts use `--violet` for allowed volume and `--danger` for blocked volume; the legend
  repeats the labels so color is never the only signal.
- The top bar shows a visible "Simulated data" badge in the fixture build. A live build
  with no adapter instead shows a neutral "No adapter" chip, and every data surface
  renders an explanatory empty state.

## Theming

- One attribute drives every surface: `<html data-theme="light|dark">`, written by an
  inline script in the site layouts and console HTML shells before first paint so no flash occurs.
- One storage key drives the preference on every surface: `localStorage["blume-theme"]`.
  The docs runtime hardcodes that key, so the site and console use it too and migrate a
  legacy `backstop-theme` value once. Never introduce a second key.
- Two modes exist: `system` (default) and `explicit`. `system` reads
  `prefers-color-scheme` and removes the stored key; `explicit` stores `light` or `dark`.
- The toggle cycle is `system → opposite of resolved → system`. Returning to `system`
  clears the stored key, so following the device preference is always recoverable in one
  click. `apps/site/src/lib/theme.ts` owns the cycle; `apps/site/src/components/site/ThemeToggle.tsx` renders it.
- `data-theme-mode` mirrors the mode for styling and for tests.
- Dark palettes are keyed only on `:root[data-theme="dark"]`; no palette is duplicated in
  a media query. Marketing, docs, dashboard and playground all read the same tokens.
- The marketing site and the app scope differ in hue, not in mechanism: `.app-theme`
  remaps token values, so the toggle behaves identically everywhere.

## Geometry

- Radii: 2px for chips, 4px for buttons, 6–8px for scene cards, 10px for window shells.
  Page sections and marketing cards are square.

### Console geometry

The console is the deliberate exception: it reads as a machined operator surface, so
corners are softly broken inside `.app-theme` only. Tokens live at the top of
`web/apps/console/src/styles/app-theme.css`.

| Token | Value | Use |
|---|---|---|
| `--app-r-xs` | 4px | Pills, chips, code, `kbd`, palette/select items, sim badge |
| `--app-r-control` | 6px | Inputs, buttons, segments, select trigger, toasts, first-run steps |
| `--app-r-panel` | 8px | Panels, KPI cards, breakers, empty states, first-run card |
| `--app-r-popover` | 10px | Command palette, select popup |
| `--app-r-dialog` | 12px | Inspector drawer (left edge; 0 below 560px) |

- Nested-radius rule: a control inset in a rounded panel uses the inward radius
  (control 6px inside panel 8px), never the panel radius — identical radii pinch.
- Panels that clip (panels, KPIs, empty states) set `overflow: hidden` so inner rules
  cannot escape the corner.
- Switches stay at 999px; the marketing scope keeps square geometry and 2/4px chips and
  buttons.
- Borders: 1px `--line`; 1px `--line-strong` on hover/focus contexts.
- Shadows: none on marketing surfaces; scene cards may use a single soft shadow already
  defined for realism.
- Layout: max width `1240px`, gutter `clamp(20px, 4.6vw, 64px)`.
- Section rhythm: 96–128px vertical desktop, 64–80px mobile.
- Feature mosaic: 2×3 hairline grid, no gaps, no radius; single column below 760px.

## Motion

| Token | Value | Use |
|---|---|---|
| instant | 0ms | State swaps |
| fast | 100ms | Hover, press |
| normal | 180ms | Menus, tabs |
| moderate | 280ms | Panels, reveals |
| slow | 450ms | Page-level sequences |

- Animate `transform` and `opacity` only.
- `prefers-reduced-motion: reduce` disables reveal transforms, scene looping and Lenis.
  The console also honors a session-level reduce-motion switch and disables its Motion
  page transition when either is set.
- Scene playback is one-shot by default and replayable by button; offscreen scenes pause.
- Stack marquee: two counter-scrolling rows, 44–52s linear loops, pause on hover, and a
  static strip under `prefers-reduced-motion`; decorative, with an sr-only item list.
- No scroll hijacking. Lenis is optional smooth scrolling, never a scroll-jack.

### Console motion

Console chrome is curve-based and never longer than 300 ms. Tokens sit beside the radius
tokens in `app-theme.css`.

| Token | Value | Use |
|---|---|---|
| `--app-t-fast` | 100 ms | Hover, press, color and border swaps |
| `--app-t-normal` | 180 ms | Backdrop fade, page fade |
| `--app-t-moderate` | 280 ms | Panel rise, chart bars, nav marker, drawer slide |
| `--app-ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Entrances, chart reveals |
| `--app-ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Two-way transitions |
| `--app-ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Inspector sheet |

- Press feedback is `scale(0.97)` on standalone controls only — never on a control inside
  a shared group (segments, switches).
- Entrance: panels and KPIs rise 6px with a 40/80/120 ms stagger, capped at 120 ms.
- Chart bars reveal once with `scaleY` and an 18 ms-per-column delay.
- The command palette stays instant: it is a keyboard-first surface.
- The Base UI select popup animates `translate` (not `transform`) because Base UI positions
  the element with `transform`.
- Both `prefers-reduced-motion` and the session reduce-motion switch remove movement and
  keep only opacity; the inspector still opens and closes.

## Telemetry modes

The console ships two data modes behind a build-time alias (`@workspace` in
`apps/console/vite.config.ts`):

- **demo** (default `pnpm build`): fixtures from `src/data/demo.ts`; the shell shows
  "Simulated data", Overview shows the first-run path, and every data surface is labelled
  as a fixture.
- **live** (`pnpm build:live`, used by `pnpm build:production` and Vercel): the alias
  resolves `src/data/live.ts`, an empty adapter. The fixture module is never in the module
  graph, so no fixture code or identifier can be emitted. The shell shows "No adapter" and
  every surface renders an explanatory empty state.
- The gate `pnpm verify:workspace` builds both modes and greps the emitted console JS for
  fixture sentinels (`research-agent`, `batch-indexer`, `req_09f41c`, `budget-research`):
  the live build must be clean and the demo build must contain them.
- `src/lib/telemetry.ts` holds only types, the `TelemetryAdapter` interface, and the
  re-export, so pages import data from one site and components keep type-only imports.

## Components

- Buttons: square-ish 4px radius, 1px border for secondary, solid violet for primary,
  mono uppercase only for technical actions.
- Links: violet text, arrow affordance for navigational CTAs.
- Cards: square, hairline border, page fill or `--surface`, no floating shadows.
- Tables (dashboard): sticky header, 1px row rules, tabular numerals, stable row ids;
  TanStack Table owns sorting and filtering, Backstop tokens own the skin.
- Charts: uPlot canvas in the console (`TrafficChart`), token-colored and rebuilt on theme
  change; axis labels state the window. No fake precision.
- Console palette: Base UI dialog + cmdk, hairline panel, grouped mono section labels,
  lime selected row in dark; opens on Cmd/Ctrl+K, `/` or the topbar trigger.
- Feedback: sonner toast, lower right, surface fill and hairline border; confirms local UI
  actions only, never implies a runtime mutation.
- Overlays portalled outside `.app-frame` carry `app-theme` so tokens survive the portal.
- Telemetry is explicit about provenance: the demo build carries a persistent
  "Simulated data" chip and a first-run panel that says the workspace is a fixture; the
  live build says "No adapter" and every data surface explains the absence. The
  playground is always labelled as a browser simulation.

## Content Rules

- Sentence case headings. No marketing superlatives without proof.
- Every number must be traceable to the repository (0.0972 ms, 8/10, 500 tokens, MIT).
- No invented provider logos, customers, testimonials, or SLAs.
- Monospace for API names, events, budgets and identifiers.
- Copy explains the mechanism first, the benefit second.

## Accessibility

- WCAG 2.2 AA contrast is targeted in both schemes. Text/background pairs were checked
  by hand against computed styles during screenshot review; there is no automated contrast
  gate in `scripts/verify.mjs` yet. See "Known Limitations".
- Visible focus ring: 2px `--focus-ring`, 2px offset.
- Semantic landmarks, one H1 per route, skip link first in DOM.
- Menus: hover open, click/keyboard toggle, Escape closes and returns focus, outside click
  closes, `aria-expanded`/`aria-controls` correct.
- Forms and simulation controls: labels, keyboard-operable, no pointer-only actions.
