# Console softness, motion, user flow and demo/telemetry separation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** ready to execute.

**Goal:** Make the Backstop console read as a machined, soft-cornered operations
surface with purposeful motion, a first-run path that explains itself, and a
telemetry layer whose demo fixtures cannot reach a live build.

**Architecture:** All visual changes stay inside the console token scope
(`.app-theme`) and the console stylesheet, so the marketing site's square,
hairline identity is untouched. Telemetry is split into two adapter modules
(`data/demo.ts`, `data/live.ts`) resolved by a build-time `@workspace` alias —
in a live build the fixture module is never in the module graph, so no
tree-shaking assumption is required. The fixture gate is proven by grepping the
emitted console JS for fixture sentinels.

**Tech Stack:** Vite 8 + React 19, TypeScript, Base UI (`@base-ui-components/react`),
TanStack Table, uPlot, Motion (`motion/react`), sonner, cmdk; CSS custom
properties in `apps/console/src/styles/app-theme.css`; pnpm workspace.

**Spec:** `research/dashboard-ux-and-demo-gating.md`

## Global Constraints

- The console lives at `web/apps/console`; the marketing site at `web/apps/site`.
  Do not modify `src/backstop/`, `ts/`, or the site's styles.
- Every new rule is scoped to `.app-theme` (or a portal surface that carries
  `.app-theme`). The marketing palette and square geometry must not change.
- The console palette (lime on charcoal / olive on bone) is fixed. No new colors.
- Motion uses the tokens added in Task 1 only. No `transition: all`. No
  `scale(0)`. No animation longer than 300 ms for chrome; the inspector drawer
  may run 280 ms.
- Every animation needs a reduced variant: `prefers-reduced-motion` and the
  existing `:root[data-motion="reduced"]` override must both keep the interface
  usable. Opacity may remain; movement must not.
- Build chain is `cd web && pnpm build` (site → console → compose). Console-only
  builds are `pnpm --filter @backstop/console build`.
- Do not introduce a new npm dependency for this work.
- Demo fixtures are a development/showcase artifact. The live build must contain
  none of their sentinels; the demo build must contain them.

## Review Focus

1. **Reduced motion**: with `prefers-reduced-motion: reduce` (and the in-app
   Motion = reduced preference), no element may remain translated/scaled or
   invisible, and the inspector must still open and close.
2. **Portal theming**: the inspector and any new overlay must carry
   `.app-theme` on its portal surface, or it will fall back to the marketing
   tokens in dark mode.
3. **Live build honesty**: with the live adapter, no page may show a fabricated
   number, a "Simulated" badge, or a blank panel without an explanatory empty
   state.
4. **Nested corners**: a control or row inset inside a rounded panel must not
   reuse the panel's radius (it pinches); use the inward radius.
5. **Keyboard**: the inspector must trap focus, close on Escape, and return
   focus to the row that opened it; table rows must remain reachable by Tab.

---

### Task 1: Radius and motion tokens

**Files:**
- Modify: `web/apps/console/src/styles/app-theme.css` (top of file, after the header comment)

**Interfaces:**
- Produces: `--app-r-xs` (4px), `--app-r-control` (6px), `--app-r-panel` (8px),
  `--app-r-popover` (10px), `--app-r-dialog` (12px), `--app-t-fast` (100ms),
  `--app-t-normal` (180ms), `--app-t-moderate` (280ms),
  `--app-ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`),
  `--app-ease-in-out` (`cubic-bezier(0.77, 0, 0.175, 1)`),
  `--app-ease-drawer` (`cubic-bezier(0.32, 0.72, 0, 1)`).

- [ ] **Step 1: Add the token block**

Insert immediately after the file's opening comment:

```css
.app-theme {
  /* Geometry: scoped so the marketing site keeps its square identity. */
  --app-r-xs: 4px;
  --app-r-control: 6px;
  --app-r-panel: 8px;
  --app-r-popover: 10px;
  --app-r-dialog: 12px;

  /* Motion: curve-based chrome, never longer than 300ms. */
  --app-t-fast: 100ms;
  --app-t-normal: 180ms;
  --app-t-moderate: 280ms;
  --app-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --app-ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --app-ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
}
```

- [ ] **Step 2: Verify the tokens resolve**

Run: `cd web/apps/console && pnpm build`
Expected: build succeeds and the emitted `console-assets/*.css` contains
`--app-r-panel:8px`.

Run: `grep -l "app-r-panel" dist/console-assets/*.css`
Expected: one matching stylesheet path.

- [ ] **Step 3: Commit**

```bash
git add web/apps/console/src/styles/app-theme.css
git commit -m "feat(console): scoped radius and motion tokens"
```

### Task 2: Softness pass across components

**Files:**
- Modify: `web/apps/console/src/styles/app-theme.css`

**Interfaces:**
- Consumes: the radius tokens from Task 1.

- [ ] **Step 1: Panels and surfaces**

Apply to `.app-panel`: `border-radius: var(--app-r-panel); overflow: hidden;`
(`overflow: hidden` is safe — no sticky or absolutely positioned descendants
live inside panels; `.app-table-wrap` keeps its own horizontal scroll).
Apply `var(--app-r-xs)` to `.app-pill`, `.app-chip`, `.app-code`,
`.app-table td .app-rule-note` is text only (no change).

- [ ] **Step 2: Controls**

Apply `var(--app-r-control)` to `.app-search input`, `.app-segment`,
`.app-select select`, `.app-select-trigger`, `.app-reset`, `.app-segment-solo`,
`.app-command-trigger`, `.app-empty button` keeps `border: 0` (no radius).
Keep `.app-switch` and `.app-switch-thumb` at `999px`.

- [ ] **Step 3: Popovers, palette, toasts**

Apply `var(--app-r-popover)` to `.app-palette`, `.app-select-popup`;
`var(--app-r-xs)` to `.app-palette-item`, `.app-select-item`,
`.app-palette-foot kbd`, `.app-palette-item kbd`, `.app-command-trigger kbd`;
`var(--app-r-control)` to `.app-toast`.
Also `.app-kpi` gets `border-radius: var(--app-r-panel)` and
`.app-breaker` / `.app-figure` if present get the panel radius.

- [ ] **Step 4: Nested radius inside panels**

For `.app-detail > div` (the inspector/request detail cells), when they sit
flush inside a rounded panel the outer corners must follow the panel:
`.app-detail` gets `border-radius: var(--app-r-panel)` only in the inspector
surface (Task 4 adds `.app-inspector .app-detail`); do not round the table-cell
variant. `.app-search input` inside `.app-toolbar` uses the control radius,
which is already inward of the panel radius.

- [ ] **Step 5: Symmetry**

Unify panel chrome: `.app-panel-head` padding `12px 16px`,
`.app-panel-body` padding `16px`, `.app-panel-note` padding `12px 16px`,
`.app-health` padding `4px 16px 8px`, `.app-bounds` padding `4px 16px 12px`,
`.app-setting-row` padding `12px 16px`. First and last table cells stay at
`15px` because the table sits inside the panel body's 16px edge; change the
table cell horizontal padding to `16px` for alignment.

- [ ] **Step 6: Visual check**

Run: `cd web && pnpm --filter @backstop/console build`
Then screenshot: `python3 /tmp/pw/shot2.py /dashboard/ /tmp/console-soft.png 900 "" dark`
Expected: panels, chips, pills, inputs and the palette trigger all show a small
consistent curve; no corner is clipped and no panel content overflows.

- [ ] **Step 7: Commit**

```bash
git add web/apps/console/src/styles/app-theme.css
git commit -m "feat(console): soften panel, control and popover geometry"
```

### Task 3: Motion pass

**Files:**
- Modify: `web/apps/console/src/styles/app-theme.css`
- Modify: `web/apps/console/src/components/app/RequestChart.tsx`

**Interfaces:**
- Consumes: `--app-t-*` and `--app-ease-*` from Task 1.

- [ ] **Step 1: Press and hover feedback**

Add to `.app-reset`, `.app-segment-solo`, `.app-command-trigger`,
`.app-select-trigger`, `.app-pill` is read-only (skip), and `.app-nav a`:

```css
transition:
  background-color var(--app-t-fast) var(--app-ease-out),
  border-color var(--app-t-fast) var(--app-ease-out),
  color var(--app-t-fast) var(--app-ease-out),
  transform var(--app-t-fast) var(--app-ease-out);
```

and to the pressable set: `:active { transform: scale(0.97); }` with
`transform-origin: center`. Exclude `.app-switch` and `.app-segment button`
(they are inside a grouped control; scaling the group is wrong).

- [ ] **Step 2: Sidebar active marker**

Give `.app-nav a[aria-current="page"]` a `::before` bar 2px wide, full height,
inset at the left edge, `background: var(--violet)`,
`transform-origin: center`, and
`animation: app-marker var(--app-t-moderate) var(--app-ease-out) both;`
with keyframes `from { transform: scaleY(0); opacity: 0 }`.
The link itself gets `position: relative`.

- [ ] **Step 3: Entrance stagger for cards**

Add:

```css
@keyframes app-rise {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}
.app-content .app-kpi,
.app-content .app-panel {
  animation: app-rise var(--app-t-moderate) var(--app-ease-out) both;
}
.app-content .app-kpi:nth-child(2) { animation-delay: 40ms; }
.app-content .app-kpi:nth-child(3) { animation-delay: 80ms; }
.app-content .app-kpi:nth-child(4) { animation-delay: 120ms; }
```

The existing `motion.div` page wrapper already fades the page; the stagger
applies to the cards below it and must not exceed 120 ms.

- [ ] **Step 4: Chart bars reveal once**

In `RequestChart.tsx`, pass the column index as a CSS property on the stack
element: `style={{ "--i": index } as React.CSSProperties}`.
In CSS:

```css
.app-bar-stack {
  transform-origin: bottom;
  animation: app-bar-grow var(--app-t-moderate) var(--app-ease-out) both;
  animation-delay: calc(var(--i, 0) * 18ms);
}
@keyframes app-bar-grow {
  from { transform: scaleY(0.04); opacity: 0.4; }
  to { transform: none; opacity: 1; }
}
```

- [ ] **Step 5: Palette, select popup, toast**

The command palette stays instant (no entry animation) — it is a
keyboard-first surface. The Base UI select popup gets
`animation: app-pop var(--app-t-fast) var(--app-ease-out) both;`
(`from { opacity: 0; transform: translateY(-2px) }`). Sonner keeps its own
motion; only its radius changes (Task 2).

- [ ] **Step 6: Reduced motion**

Inside the existing `:root[data-motion="reduced"]` block and a
`@media (prefers-reduced-motion: reduce)` block, set
`animation-duration: 0.001ms !important` for the new keyframes and replace
`transform` press feedback with none:

```css
@media (prefers-reduced-motion: reduce) {
  .app-content .app-kpi,
  .app-content .app-panel,
  .app-bar-stack,
  .app-nav a[aria-current="page"]::before {
    animation: none !important;
  }
  .app-reset:active,
  .app-segment-solo:active,
  .app-command-trigger:active,
  .app-select-trigger:active {
    transform: none;
  }
}
```

- [ ] **Step 7: Verify**

Run: `cd web && pnpm -r typecheck` → expect exit 0.
Run console build; screenshot `/dashboard/` twice (dark, then with
`data-motion="reduced"` injected) and confirm bars are fully drawn and cards
visible in both.

- [ ] **Step 8: Commit**

```bash
git add web/apps/console/src/styles/app-theme.css web/apps/console/src/components/app/RequestChart.tsx
git commit -m "feat(console): press, entrance and chart-reveal motion"
```

### Task 4: Request inspector drawer

**Files:**
- Modify: `web/apps/console/src/components/app/RequestsExplorer.tsx`
- Modify: `web/apps/console/src/styles/app-theme.css`

**Interfaces:**
- Consumes: Base UI `Dialog` (`@base-ui-components/react/dialog`), tokens from
  Task 1.
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Replace the inline detail panel**

Delete the second `<section className="app-panel">` (the "Decision detail"
panel) and render the same `<dl className="app-detail">` inside a
`Dialog.Root`/`Dialog.Portal` slide-over, opened when `selected` is set:

```tsx
<Dialog.Root open={row !== null} onOpenChange={(next) => { if (!next) setSelected(null); }}>
  <Dialog.Portal>
    <Dialog.Backdrop className="app-theme app-inspector-backdrop" />
    <Dialog.Popup className="app-theme app-inspector" aria-label="Request decision detail">
      <header className="app-inspector-head">…id, outcome pill, close button…</header>
      {row ? <dl className="app-detail">…existing cells…</dl> : null}
      <p className="app-inspector-note">…describe(row)…</p>
    </Dialog.Popup>
  </Dialog.Portal>
</Dialog.Root>
```

Keep the row `onClick`/`onKeyDown` selection, `aria-selected`, and the existing
`describe()` text. Use `Dialog.Close` for the close button (X icon from
`@backstop/icons`).

- [ ] **Step 2: Inspector CSS**

Add, all inside `.app-theme` scope:

```css
.app-inspector-backdrop {
  position: fixed; inset: 0; z-index: 90;
  background: color-mix(in srgb, var(--bg) 55%, transparent);
  backdrop-filter: blur(2px);
  transition: opacity var(--app-t-normal) var(--app-ease-out);
}
.app-inspector-backdrop[data-starting-style],
.app-inspector-backdrop[data-ending-style] { opacity: 0; }

.app-inspector {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 91;
  display: flex; flex-direction: column;
  width: min(420px, 100vw);
  border-left: 1px solid var(--line);
  border-radius: var(--app-r-dialog) 0 0 var(--app-r-dialog);
  background: var(--surface);
  box-shadow: -24px 0 60px -30px rgb(10 14 8 / 0.45);
  transition:
    transform var(--app-t-moderate) var(--app-ease-drawer),
    opacity var(--app-t-normal) var(--app-ease-out);
}
.app-inspector[data-starting-style],
.app-inspector[data-ending-style] { transform: translateX(24px); opacity: 0; }
```

`.app-inspector .app-detail` becomes a single column
(`grid-template-columns: 1fr`) with `padding: 0 16px 16px`.

- [ ] **Step 3: Reduced motion**

Add `.app-inspector`, `.app-inspector-backdrop` to the reduced-motion block:
transition-duration 0.001ms (the existing global reduced-motion rule already
does this if the selectors are in scope — confirm by screenshot, and add the
portal surfaces explicitly because Base UI portals to `<body>` outside
`.app-frame`).

- [ ] **Step 4: Verify focus and keyboard**

Run: `cd web && pnpm --filter @backstop/console build && pnpm typecheck`
Screenshot: click the first row on `/dashboard/requests/`, capture with
`/tmp/pw/shot2.py "/dashboard/requests/" /tmp/inspector.png 900 "tbody tr" dark`.
Manually confirm Escape closes the drawer and focus returns to the row.

- [ ] **Step 5: Commit**

```bash
git add web/apps/console/src/components/app/RequestsExplorer.tsx web/apps/console/src/styles/app-theme.css
git commit -m "feat(console): request inspector drawer"
```

### Task 5: Telemetry split, build modes, workspace badge

**Files:**
- Modify: `web/apps/console/src/lib/telemetry.ts` (types only + re-export)
- Create: `web/apps/console/src/data/demo.ts` (fixtures moved here)
- Create: `web/apps/console/src/data/live.ts`
- Modify: `web/apps/console/vite.config.ts`
- Modify: `web/apps/console/package.json`
- Modify: `web/apps/console/src/components/app/AppShell.tsx`
- Modify: every page importing `simulatedTelemetry` (13 files)

**Interfaces:**
- Produces from either `@workspace` module:
  - `export const telemetry: TelemetryAdapter`
  - `export const workspace: { simulated: boolean; label: string; detail: string }`
- `@/lib/telemetry` re-exports `telemetry`, `workspace` and all existing types,
  so pages keep one import site and components keep type-only imports.

- [ ] **Step 1: Move fixtures**

Move everything from `lib/telemetry.ts` below the `TelemetryAdapter` interface
into `src/data/demo.ts`, exporting `telemetry = simulatedTelemetry` (rename the
const) and:

```ts
export const workspace = {
  simulated: true,
  label: "Simulated workspace",
  detail: "local / runtime",
} as const;
```

Keep `lib/telemetry.ts` holding only the types, `TelemetryAdapter`, and:

```ts
export { telemetry, workspace } from "@workspace";
export * from "@workspace"; // no — only the two names
```

(Just `export { telemetry, workspace } from "@workspace";`.)

- [ ] **Step 2: Add the live adapter**

`src/data/live.ts` implements the same interface with no fixtures:
`overview()` returns `{ kpis: [], series: [], budgets: [], events: [], providers: [] }`,
every list method returns `[]`, `series()` returns `[]`, and:

```ts
export const workspace = {
  simulated: false,
  label: "Unconnected",
  detail: "no telemetry adapter",
} as const;
```

- [ ] **Step 3: Alias by mode**

```ts
export default defineConfig(({ mode }) => ({
  // …
  resolve: {
    alias: {
      "@": resolve(root, "src"),
      "@workspace": resolve(root, "src/data", mode === "live" ? "live" : "demo"),
    },
  },
  // …
}));
```

Add `"build:demo": "vite build"` and `"build:live": "vite build --mode live"`
to the console `package.json`; `build` stays `vite build` (demo).

- [ ] **Step 4: Rename imports**

In all 13 pages replace `simulatedTelemetry` with `telemetry`
(`import { telemetry } from "@/lib/telemetry";`). Do not change component
type-only imports.

- [ ] **Step 5: Shell badge and copy**

In `AppShell.tsx` replace the hardcoded `Simulated workspace` / `local / runtime`
block and the `app-sim` badge with `workspace.label`, `workspace.detail`, and
render the badge only when `workspace.simulated`. When it is not simulated,
render a neutral `No adapter` chip instead. Remove the word "simulated" from
page ledes where it describes the fixture window; the persistent badge carries
that fact. Keep the "Fixture data" chip on Overview only when
`workspace.simulated`.

- [ ] **Step 6: Verify both builds**

Run: `cd web/apps/console && pnpm build && pnpm build:live && pnpm build`
Expected: all three succeed. Then:
`grep -l "research-agent" dist/console-assets/*.js` → at least one match
(demo). Run `pnpm build:live` again and repeat the grep → no match.

- [ ] **Step 7: Commit**

```bash
git add web/apps/console
git commit -m "feat(console): split demo and live telemetry behind a build alias"
```

### Task 6: First-run panel and empty states

**Files:**
- Create: `web/apps/console/src/components/app/FirstRun.tsx`
- Create: `web/apps/console/src/components/app/EmptyState.tsx`
- Modify: `web/apps/console/src/pages/overview.tsx`
- Modify: `web/apps/console/src/pages/budgets.tsx`, `agents.tsx`, `policies.tsx`
- Modify: `web/apps/console/src/styles/app-theme.css`

**Interfaces:**
- `FirstRun` consumes `workspace` from `@/lib/telemetry`; renders `null` when
  `!workspace.simulated`.
- `EmptyState({ title, children })` renders `.app-empty` with a panel border.

- [ ] **Step 1: First-run panel**

`FirstRun` renders a panel above the KPI strip on Overview when
`workspace.simulated` and `localStorage.getItem("backstop-console-started")`
is unset. Three numbered steps, each a link:

1. "Inspect a blocked request" → `/dashboard/requests/?outcome=blocked`
2. "Read the policy that stopped it" → `/dashboard/policies/`
3. "Replay the scenario in the playground" → `/playground/`

A "Dismiss" button sets `backstop-console-started` to `"1"` and hides it.
Copy must state that the workspace is a fixture, not a live runtime.

- [ ] **Step 2: Empty states**

Overview: when `kpis.length === 0`, replace the KPI/panels region with
`<EmptyState title="No telemetry connected">` explaining the live build ships
without fixtures and pointing at `docs/dashboard.md`.
Budgets/agents/policies: when their arrays are empty, render `EmptyState`
instead of an empty table.

- [ ] **Step 3: CSS**

`.app-firstrun` uses the panel radius, a `list-style: none` grid of three steps
with numbered markers in `--violet`, and a dismiss button styled like
`.app-reset`. `.app-empty--panel` adds `border: 1px solid var(--line)` and
`border-radius: var(--app-r-panel)`.

- [ ] **Step 4: Verify**

Screenshot `/dashboard/` in dark and light; confirm the panel renders once,
dismisses, and stays dismissed after reload (localStorage).
Build live mode and screenshot `/dashboard/`; confirm the connect empty state
and no badge.

- [ ] **Step 5: Commit**

```bash
git add web/apps/console
git commit -m "feat(console): first-run path and honest empty states"
```

### Task 7: Fixture gate, dead CSS removal, documentation

**Files:**
- Create: `web/scripts/verify-workspace.mjs`
- Modify: `web/package.json`
- Delete: `web/apps/site/src/styles/app-theme.css` (dead: no import, no class use)
- Modify: `DESIGN.md`, `IMPLEMENTATION_PROGRESS.md`, `KNOWN_LIMITATIONS.md`

**Interfaces:**
- `node scripts/verify-workspace.mjs --expect=clean` exits 1 on any fixture
  sentinel; `--expect=demo` exits 1 when sentinels are absent.

- [ ] **Step 1: Write the gate**

The script reads every file matching
`apps/console/dist/console-assets/*.js`, searches for the sentinels
`research-agent`, `batch-indexer`, `req_09f41c`, `budget-research`, and prints
the offending file for each hit. Exit codes as in **Interfaces**.

- [ ] **Step 2: Wire the scripts**

Add to `web/package.json`:

```json
"verify:workspace": "pnpm --filter @backstop/console build:live && node scripts/verify-workspace.mjs --expect=clean && pnpm --filter @backstop/console build && node scripts/verify-workspace.mjs --expect=demo"
```

- [ ] **Step 3: Run it**

Run: `cd web && pnpm verify:workspace`
Expected: the live pass prints `clean`, the demo pass prints `demo fixtures present`, exit 0.
Then `pnpm build` to leave `web/dist` on the demo build, and `pnpm verify`.

- [ ] **Step 4: Delete the dead site stylesheet**

Confirm first: `grep -rn "app-theme" web/apps/site/src --include=*.astro --include=*.tsx`
returns nothing. Then `git rm web/apps/site/src/styles/app-theme.css` and
`cd web/apps/site && pnpm build`; the rendered site must be unchanged.

- [ ] **Step 5: Documentation**

- `DESIGN.md`: add a "Console geometry and motion" subsection with the radius
  and motion token tables, the nested-radius rule, and the press/drawer
  conventions.
- `DESIGN.md`: add "Telemetry modes" — demo (default, labeled, fixtures) and
  live (`--mode live`, no fixtures, connect empty states), plus the gate command.
- `IMPLEMENTATION_PROGRESS.md`: append this pass with its date, files, and the
  verification commands that passed.
- `KNOWN_LIMITATIONS.md`: state that live mode has no transport yet — the live
  adapter is an empty implementation awaiting a collector endpoint; the
  deployed console is the demo build.

- [ ] **Step 6: Full verification**

Run: `cd web && pnpm -r typecheck && pnpm build && pnpm verify && pnpm verify:workspace`
Run screenshots at 1440 and 390 for `/dashboard/`, `/dashboard/requests/`,
`/dashboard/audit-logs/`, `/dashboard/policies/`, `/playground/` in light and
dark. Inspect each for clipped corners, overflow and missing reduced-motion
fallbacks.

- [ ] **Step 7: Commit and push**

```bash
git add -A
git commit -m "chore(console): fixture gate, docs and dead stylesheet removal"
git push origin main
```
