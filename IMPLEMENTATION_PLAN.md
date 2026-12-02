# Backstop Web Ecosystem — Implementation Plan

> **As built (2026-12-01):** the plan below was the initial Next.js static-export plan.
> It is retained as the record of route and content decisions. The shipped implementation
> lives in `web/` as an Astro 7 + Blume 2 marketing/docs app with a Vite 8 console; the
> Next.js `site/` directory has been removed. Current build and verification commands are
> `cd web && pnpm build && pnpm verify`; see `ARCHITECTURE.md`, `DEPENDENCY_DECISIONS.md`
> and `IMPLEMENTATION_PROGRESS.md` for the as-built state.

> **For agentic workers:** Work task by task. Each task ends with `npm run build` plus
> `python3 scripts/verify-web.py`; no git repository exists in this workspace, so a
> task is "committed" by a passing build, a passing verification run, and a line in
> `IMPLEMENTATION_PROGRESS.md`.

**Goal:** Rebuild and expand Backstop's web presence as one Next.js static-export app:
shared design system, complete marketing narrative, product and solution pages,
playground, onboarding, expanded documentation, and a read-only operational dashboard.

**Architecture:** One Next.js App Router app with `output: "export"`. Marketing pages are
server components composed from section components; interactive surfaces (guardrail
scenes, playground, dashboard widgets) are client islands. All visual values come from
semantic CSS tokens in `app/globals.css`. Content lives in typed modules under `lib/` so
routes, sitemap, navigation and pages cannot drift. A sitemap-driven Playwright harness
verifies every published route.

**Tech Stack:** Next.js 16 (static export), React 19, TypeScript 5, CSS custom properties,
GSAP + Lenis + vendored stageshow (existing), Lucide icons, Fontsource variable fonts
(Inter Tight, Geist Mono). Playwright (Python binding, already installed) for verification.

**Spec:** The user-supplied rebuild brief (sections 1–36) in the session, executed through
the goal created alongside this plan. Adaptations and rejected stack items are recorded in
`DEPENDENCY_DECISIONS.md`.

## Global Constraints

- Keep the established palette exactly: `--bg #ffffff/#0d0d0d`, `--ink`, `--violet
  #6c35f5`, lavender, all tokens in `app/globals.css`. No new brand color.
- Keep the restored legacy footer structure (`.site-footer`, footer signature wordmark).
- System light/dark by default via `prefers-color-scheme`; an explicit override may be
  added in Task 15 and must not flash on first paint.
- Only publish routes with truthful content. No invented benchmarks, providers, SLAs or
  integrations. Repo-sourced facts only: 0.0972 ms p50 control path on a 94 B payload,
  8 of 10 offline calls blocked at a 500-token budget, MIT license, Python 3.10–3.12,
  OpenAI + Anthropic wrappers, optional Redis shared budgets, optional proxy mode.
- Dashboard and playground data must be labeled simulated wherever shown.
- Static export only: no server runtime, no secrets, no client-side API keys.
- Do not modify the Python/TypeScript runtime or delete `legacy/`.
- No new runtime dependency without an entry in `DEPENDENCY_DECISIONS.md`.
- English only. WCAG 2.2 AA. Respect `prefers-reduced-motion`.

## Published Route Contract

Every route below must exist in `out/`, appear in `app/sitemap.ts` via `lib/routes.ts`,
and be linked from navigation, footer, or a parent page.

| Route | Owner / content |
|---|---|
| `/` | Homepage narrative (existing, gaps filled in Task 9) |
| `/product/budget-enforcement/` | Capability page |
| `/product/circuit-breaking/` | Capability page |
| `/product/concurrency-control/` | Capability page |
| `/product/agent-isolation/` | Capability page |
| `/product/observability/` | Capability page |
| `/solutions/ai-agents/` | Solution page |
| `/solutions/coding-agents/` | Solution page |
| `/solutions/multi-agent-systems/` | Solution page |
| `/solutions/production-llm-applications/` | Solution page |
| `/integrations/` | Supported SDKs/providers only |
| `/benchmarks/` | Methodology + reproducibility, sourced |
| `/security/` | In-process boundary, data handling |
| `/architecture/` | Request lifecycle, enforcement path |
| `/playground/` | Deterministic simulator, labeled |
| `/get-started/` | Guided onboarding |
| `/guardrails/` | Existing guardrail demo page |
| `/runtime/` | Existing runtime overview page |
| `/docs/` | Quickstart |
| `/docs/installation/` | Installation |
| `/docs/concepts/` | Core concepts |
| `/docs/budget-enforcement/` | Concept + config |
| `/docs/circuit-breakers/` | Concept + config |
| `/docs/concurrency/` | Concept + config |
| `/docs/agent-isolation/` | Concept + config |
| `/docs/integrations/` | Providers, Redis, proxy |
| `/docs/python-sdk/` | Python SDK reference |
| `/docs/typescript-sdk/` | TypeScript SDK reference |
| `/docs/configuration/` | Configuration reference |
| `/docs/observability/` | Telemetry surface |
| `/docs/examples/` | Worked examples |
| `/docs/api/` | API reference |
| `/docs/troubleshooting/` | Errors and fixes |
| `/docs/architecture/` | Existing deep dive |
| `/docs/benchmarks/` | Existing benchmark detail |
| `/docs/contributing/` | Contribution guide |
| `/dashboard/` | Overview, labeled simulated |
| `/dashboard/requests/` | Request explorer |
| `/dashboard/budgets/` | Budget management |
| `/dashboard/policies/` | Policy list |
| `/dashboard/agents/` | Agent list |
| `/dashboard/circuit-breakers/` | Breaker states |
| `/dashboard/providers/` | Provider health |
| `/dashboard/analytics/` | Time-series |
| `/dashboard/audit-logs/` | Event log |
| `/dashboard/settings/` | Read-only settings |

Off-limits routes (no truthful content available; documented in `KNOWN_LIMITATIONS.md`):
`/blog`, `/about`, `/community`, `/pricing`. (`/changelog` was added during
implementation once the repository could supply a truthful release timeline.)

## Review Focus

1. **Deep-link refresh with trailing slash** — every route must work when its exported
   directory is loaded directly, not only via client navigation. Test: Task 1 harness
   opens each sitemap URL cold in a new page and asserts a non-404 title.
2. **Sitemap / route drift** — a page that exists but is absent from the sitemap silently
   disappears from verification. Test: Task 1 asserts the sitemap count equals
   `publishedRoutes.length` and that every route directory has an `index.html`.
3. **Theme correctness on first paint** — a hardcoded light color in a new section breaks
   dark mode. Test: Task 3–5 harness runs each new page in both color schemes and asserts
   zero horizontal overflow and visible headings.
4. **Keyboard/focus after the hover mega-menu refactor** — hover must not trap focus or
   leave the panel open after Escape. Test: Task 6 extends the existing keyboard check.
5. **Simulated data presented as live** — every dashboard/playground surface must carry a
   visible "simulated" label or the build fails review. Test: Task 10–13 harness asserts
   the label exists on each simulated page.

---

### Task 1: Route manifest + verification harness

**Files:**
- Create: `lib/routes.ts`
- Modify: `app/sitemap.ts`
- Create: `scripts/verify-web.py`
- Modify: `package.json` (add `"verify": "python3 scripts/verify-web.py"`)

**Interfaces:**
- Produces: `publishedRoutes: { path: string; priority?: number }[]` from `lib/routes.ts`;
  `verify-web.py` reads `http://localhost:3001/sitemap.xml`, so any route added to the
  manifest is verified automatically.

- [ ] **Step 1: Write `lib/routes.ts`** with the route table above as `path` values
      (leading slash, trailing slash except `/`), and export `publishedRoutes`.
- [ ] **Step 2: Replace the hardcoded array in `app/sitemap.ts`** with
      `publishedRoutes.map(...)`, keeping `changeFrequency: "monthly"`.
- [ ] **Step 3: Write `scripts/verify-web.py`** — Playwright Chromium at
      `/home/shiva/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`, base URL
      `http://localhost:3001`. Checks: sitemap parses; each URL returns 200 and title not
      containing "404"; no console errors; for `<viewport>` 1440×1000 and 390×844 no
      horizontal overflow; light and dark render; menu hover opens, Escape closes and
      restores focus; with `reduced_motion="reduce"` the `[data-reveal]` content is
      visible. Prints `PASS <count> routes` or a failure list, exit 1 on failure.
- [ ] **Step 4: Run `npm run build`** — expect success and `out/` populated.
- [ ] **Step 5: Run `python3 scripts/verify-web.py`** against the preview server; expect
      failures listing the routes that do not exist yet. Record baseline in
      `TEST_REPORT.md`.

### Task 2: Decision and progress documents

**Files:** Create `DESIGN.md`, `ARCHITECTURE.md`, `IMPLEMENTATION_PROGRESS.md`,
`DEPENDENCY_DECISIONS.md`, `LICENSE_AUDIT.md`, `TEST_REPORT.md`, `KNOWN_LIMITATIONS.md`.

- [ ] Write each file with the real decisions made so far: Next.js retained over Astro
      (static export already shipped, no migration risk), palette retained, fonts retained,
      Playwright Python harness, unsupported routes listed. No placeholders.
- [ ] Verify every claim against the repository; run `rg -n "TBD|Lorem ipsum"`.
- [ ] Append the current state to `IMPLEMENTATION_PROGRESS.md`.

### Task 3: Content model + page primitives

**Files:**
- Create: `lib/ecosystem.ts`
- Create: `components/site/PageHero.tsx`
- Create: `components/site/ProductPageView.tsx`
- Create: `components/site/SolutionPageView.tsx`
- Create: `components/site/ScenarioCard.tsx`
- Modify: `app/globals.css` (append `.page-*`, `.product-*`, `.scenario-*`)

**Interfaces:**
- `PageHero({ eyebrow: string; title: string; lede: string; children?: ReactNode })`
- `ProductPageView({ page: CapabilityPage })` where `CapabilityPage` includes
  `slug`, `title`, `lede`, `metrics: {value,label}[]`, `steps: {title,body}[]`,
  `code?: {label,source}`, `docsHref: string`, `scene: FeatureKind`.
- `SolutionPageView({ page: SolutionPage })` where `SolutionPage` includes
  `slug`, `title`, `lede`, `problem: string`, `points: {title,body}[]`,
  `scenario: {label,steps:string[]}`, `docsHref: string`.

- [ ] **Step 1: Write `lib/ecosystem.ts`** with the 5 capability and 4 solution entries,
      copy limited to repo-sourced capabilities.
- [ ] **Step 2: Write the three components.** Product pages render `PageHero`, a metrics
      row, numbered steps, optional `CodeBlock`, and a `Guardrail` scene panel; solution
      pages render `PageHero`, problem paragraph, points grid, `ScenarioCard`.
- [ ] **Step 3: Append CSS** using existing tokens only; square panels, 1px hairlines,
      no new radii/shadows, responsive at 980/760/620.
- [ ] **Step 4: `npm run build`** — expect type check to pass.

### Task 4: Product routes

**Files:** Create `app/product/[slug]/page.tsx` with
`generateStaticParams()` from `capabilityPages` and `generateMetadata`.
- [ ] Build, then load each of the 5 URLs; expect the page hero title, scene, and docs link.
- [ ] Verify mobile 390px: no overflow, steps stack.

### Task 5: Solution routes

**Files:** Create `app/solutions/[slug]/page.tsx` with the same pattern.
- [ ] Build, load each of the 4 URLs, verify scenario card and docs link.
- [ ] Verify light/dark and 390px.

### Task 6: Navigation, footer, sitemap wiring

**Files:** Modify `components/site/MegaMenu.tsx` (Product/Solutions columns point to new
routes), `components/site/Footer.tsx`, `components/site/Nav.tsx` (mobile links),
`app/sitemap.ts` (via manifest), `lib/routes.ts`.
- [ ] Add the new routes to the manifest; update menu/footer hrefs.
- [ ] Run the harness; expect every product/solution route 200 + no overflow.
- [ ] Re-test hover open, Escape focus return, outside click.

### Task 7: Marketing pages — integrations, benchmarks, security, architecture

**Files:** Create the four `app/<route>/page.tsx` files, plus shared editorial sections in
`lib/ecosystem.ts`. Benchmark content must cite the repository methodology and link to
`/docs/benchmarks/` and `REPO`; integrations list only OpenAI, Anthropic, Redis, Python,
TypeScript, GitHub. No logos implying endorsement.
- [ ] Verify each page in the harness; no invented values (`rg "9[0-9]\\.[0-9]+ ms|%"`).
- [ ] Cross-link from footer and homepage.

### Task 8: Get-started flow

**Files:** Create `app/get-started/page.tsx` + `components/site/GetStarted.tsx` (client).
- [ ] Step selector: SDK (Python/TypeScript) → provider (OpenAI/Anthropic) → install
      command → `backstop verify` → first wrapped call. Use existing `quickstartCode`
      and `installCommand` values. Keep it a client island only for tab/step state.
- [ ] Verify keyboard tab order and copy buttons; both themes.

### Task 9: Homepage gap sections

**Files:** Modify `app/page.tsx`, add `components/site/ProblemSection.tsx`,
`components/site/IntegrationsStrip.tsx`; update `FeatureBento` links to product pages.
- [ ] Add "The problem" (runaway loops, spend, concurrency, provider failures) and an
      integrations strip with truthful entries; link capability tiles to product pages.
- [ ] Verify homepage still passes harness and no duplicate H1.

### Task 10: Simulation engine

**Files:** Create `lib/simulation.ts`, `scripts/test-simulation.py` (Node-free check via
`npx tsx`? no — assert through the UI in Task 11 instead; this task's proof is the
harness scenario).
- [ ] `runSimulation(config: SimulationConfig): SimulationResult` — deterministic,
      token budget, requests, tokens per request, concurrency limit, provider failure
      rate, breaker threshold; returns `{ allowed, blocked, tokensUsed, remaining,
      events, circuit, queueMax }`. Pure function, no randomness.
- [ ] Verify with three fixed presets asserted via the playground UI in Task 11.

### Task 11: Playground UI

**Files:** Create `app/playground/page.tsx`, `components/playground/*`.
- [ ] Controls (budget, requests, tokens/request, concurrency, failure rate, breaker
      threshold), presets, run/pause/reset/replay, results timeline, generated Python
      snippet, visible "Simulation — not live enforcement" label.
- [ ] Verify: default preset produces allowed+blocked counts matching `lib/simulation.ts`;
      keyboard operable; reduced motion respected; no overflow at 390px.

### Task 12: Dashboard shell + data adapters

**Files:** Create `lib/telemetry.ts` (typed `TelemetryAdapter`, `simulatedAdapter`),
`app/dashboard/layout.tsx`, `components/dashboard/*` (sidebar, KPI card, table, chart).
- [ ] Adapter interface with `getOverview`, `getRequests`, `getBudgets`, `getAgents`,
      `getCircuitBreakers`, `getProviders`, `getTimeSeries`; simulated implementation
      only. Every page shows a `Simulated data` badge in the shell header.
- [ ] Verify dashboard shell renders at 390/768/1440 with collapsible sidebar.

### Task 13: Dashboard pages

**Files:** Create `app/dashboard/page.tsx` and the nine subroutes; tables use stable row
ids and client-side filters; time-series drawn as inline SVG (no chart dependency).
- [ ] Verify filters update the URL (`?status=blocked`), back/forward works, and empty
      states render. No overflow at 390px.

### Task 14: Documentation expansion

**Files:** Rewrite `components/site/DocsSide.tsx` to group all docs routes; create the
missing `app/docs/*/page.tsx`; add `app/docs/layout.tsx` prev/next + on-page TOC links;
add `public/llms.txt` and `public/llms-full.txt` generated from the docs content module.
- [ ] Content stays within documented behavior. `rg` each claim against the existing
      quickstart/architecture/benchmarks copy.
- [ ] Harness: every docs route 200, sidebar `aria-current` correct, mobile docs nav works.

### Task 15: Theme control

**Files:** Create `components/site/ThemeToggle.tsx`, `lib/theme.ts`; modify `app/layout.tsx`
(no-flash inline script), `Nav` or footer (control), `app/globals.css`
(`[data-theme="light"]` / `[data-theme="dark"]` overrides mapped onto the same tokens).
- [ ] System default; explicit light/dark persisted in `localStorage`; respond to system
      changes while in system mode; no flash on reload.
- [ ] Verify both explicit modes on 3 pages + persistence after reload.

### Task 16: SEO, accessibility, performance pass

**Files:** `app/layout.tsx`, per-page metadata, `app/sitemap.ts`, `app/robots.ts`,
JSON-LD in `app/page.tsx`, OG image reuse, focus-visible styles.
- [x] Harness: single H1 per route, skip link works, focus visible on buttons/links,
      reduced motion, no console errors, LCP measured locally (report only, no invented
      field data).

### Task 17: Final verification and delivery report

- [x] Full `npm run build`; full harness; update `TEST_REPORT.md`,
      `IMPLEMENTATION_PROGRESS.md`, `KNOWN_LIMITATIONS.md`; capture screenshots to
      `/tmp/backstop-qa/final/*` (not committed).
- [x] Report: shipped routes, deferred routes, decisions, test results, preview URL.

## Self-Review Notes

- Route contract: every route in the spec's IA that can carry truthful content is mapped
  to a task; omitted routes are recorded in `KNOWN_LIMITATIONS.md` (blog, changelog,
  about, community, pricing, storybook).
- Interfaces are named once and reused: `CapabilityPage`, `SolutionPage`,
  `publishedRoutes`, `SimulationConfig`, `runSimulation`, `TelemetryAdapter`.
- Review Focus items each have an owning test in Tasks 1, 3–6, 10–13.
- Deferred spec items (React Flow, TanStack Table/Virtual, Tremor/uPlot/ECharts, Base UI,
  coss/ReUI/Facade, Storybook, pnpm workspace) are evaluated in
  `DEPENDENCY_DECISIONS.md`; chosen replacements are lightweight, static-export safe.
