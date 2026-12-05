# Implementation Progress

Legend: `done` = shipped and verified in this workspace; `active` = being implemented;
`pending` = not started.

## Current build — `web/` workspace

| Phase | Deliverable | Status |
|---|---|---|
| 0 | Repository and product audit | done |
| 1 | Design direction (one violet palette, two scopes: marketing + console geometry) | done |
| 2 | Foundation: pnpm workspace, tokens, typography, icons, theme engine | done |
| 3 | Marketing site: 36 Astro routes, nav, mega menu, footer, feature sections | done |
| 4 | Documentation: Blume at `/docs/**`, repo-sourced content, search, TOC | done |
| 5 | Onboarding + playground: `/get-started/`, deterministic simulator | done |
| 6 | Console: shell, 15 views, request explorer, charts, meters | done |
| 7 | Quality: responsive, themes, reduced motion, axe/overflow/interaction audits, link/route verification | done |
| 8 | Production readiness: compose build, preview, docs, commit | done |

Routes verified in `web/dist`: 52 pages, 35 required routes, zero broken internal links.

## Statement coverage — 2026-12-05

- **`backstop reconcile` now answers the finance question**, not only the row
  question. `coverage_of(variance)` returns a `StatementCoverage` whose five
  buckets partition the statement total (enforced at construction), with
  `token_total_usd` as the denominator, `resolved_usd`/`unresolved_usd` as the
  split, and `coverage_pct` absent rather than zero when nothing was token-billed.
- **Credits, tax and other charges are a separate bucket**, partitioned by
  `cost_type` and read as distinct facts. A promo credit is no longer "the ledger
  failed to explain this"; a model row carrying both a credit and token spend
  contributes only its token money to the variance buckets.
- **`reconcile_statement(path, events)`** dispatches `.csv`/`.json` by suffix and
  returns the coverage; a non-ledger currency column is refused by name.
- A real partner statement is the remaining external step (audit item J) and is
  recorded in `KNOWN_LIMITATIONS.md`.

## Pilot packet — 2026-12-05

- **`docs/pilot.md`** answers what a reviewer asks before a supervised pilot:
  which bytes leave the process per path (provider calls, ledger, Redis
  counters, webhook payload, audit sink, Prometheus/OTel, read-only
  dashboard); which scopes are explicitly out; that an unreachable Redis fails
  closed by propagating the client's error and that there is no fail-open
  switch; the supported Python, SDK and OS versions; the `v1.0`/`v1.1` ledger
  downgrade boundary; the `cosign verify-blob` and `gh attestation verify`
  commands; the measured overhead; and the MIT, best-effort, no-SLA terms.
- **Overhead is now measured with the ledger off and on.**
  `benchmarks/local_overhead.py` gained `--ledger {off,on}` and reports the
  setting in its Markdown; `docs/benchmark-results-2026-12-05.md` records three
  alternating runs per setting with host, packages, payloads and fixture. The
  ledger roughly doubles the control-path p50 on this host (0.12 → 0.26 ms at
  94 B), which is why it stays opt-in.
- **The release carries a signed SBOM.** The `build` job signs
  `sbom.spdx.json` with `cosign sign-blob` and attaches the document and its
  bundle to the GitHub release; the SBOM stays out of `dist/` so PyPI is
  unaffected. `MAINTAINERS.md`'s post-tag checklist now lists it.

## Playground to proof — 2026-12-05

- The console playground's "Take it to a real wrapper" panel carries the edit,
  not just a description: the three changed client-factory lines with the
  visitor's current budget, the one `except BudgetExceededError` site, and the
  released wheel's keyless `backstop verify`. The panel labels which numbers
  are the browser model's and which are observed, and says the proof tests the
  mechanism rather than reproducing the simulation.
- `docs/quickstart.md` gains §7: `backstop incident --fixture`, the
  `$GITHUB_STEP_SUMMARY` job step, and the reminder that the fixture is
  `local-sdk-fixture`, never an observed workload. The docs link the console
  playground by its public URL because Blume base-prefixes `/docs`.
- The human-test gate (four of five first-time testers in ten minutes) is
  recorded in `KNOWN_LIMITATIONS.md` as a target; no usability session has been
  run.

## Streamed money and the Agents SDK recipe — 2026-12-05

- **`6a6e8d5` — a streamed request settles as one terminal spend record.**
  Before, only the dispatch estimate reached disk, so a stream read cheaper than
  its measured usage. The wrapper now captures final usage, labels cancelled and
  partial streams, bounds its buffer, writes schema 1.1 while 1.0 NDJSON still
  reads, and prices the provider's 1-hour cache writes at their own rate.
  `docs/ledger.md` states which record the totals count.
- **`feat(adapters): guard OpenAI Agents SDK runs`** — the recipe G of the
  pre-launch audit: `src/backstop/adapters/openai_agents.py` wraps the async
  client and injects it into `OpenAIChatCompletionsModel` / `OpenAIResponsesModel`,
  `run_scope()` scopes a run, and `examples/openai_agents_budget.py` is the
  runnable four-line diff. `openai-agents` is pinned at 0.26.2 in the `agents`
  extra and in `test`, so every CI row exercises the offline suite. The limits
  of the adapter are stated in `docs/frameworks.md`, `docs/compatibility.md` and
  as a gap in `KNOWN_LIMITATIONS.md` — offline proof, not a live provider run.

## Shared money path and maintainer handover — 2026-12-05

Three commits, in order:

- **`c9b3bed` — CI builds the web workspace before typechecking it.** The site
  job was installing with `package-lock.json` from `site/`, a tree that no longer
  exists; it now runs against `web/pnpm-lock.yaml`, and the asset test checks the
  marks `web/apps/site` actually references.
- **`e217ff1` — the shared budget is exercised against a real Redis.**
  `tests/test_redis_budget.py` runs 14 tests against `redis:7` (hold versus
  charge settlement, interleaved completions, zero-cost completion, an overrun
  that is recorded rather than clamped, two backends sharing one ceiling,
  concurrent admission through a thread barrier, USD refusal that does not strand
  a token hold, transport integration, a failed request, the async path, and a
  restarted worker inheriting the ceiling). A new CI job `shared-budget` provides
  the service and **fails when the file skips**, and `build` needs it.
- **`709f035` — handover documentation.** `MAINTAINERS.md`, `CODEOWNERS`, a
  rewritten `CONTRIBUTING.md` (setup, markers, both routes to a Redis, what each
  CI job covers, the pull-request checklist), an updated PR template, and
  `AGENTS.md` §8 pointing at both new documents.

Verified locally with the pinned in-memory and real-Redis paths:
`pytest -m "not perf"` 1,512 passed / 8 skipped; the Redis file 14 passed against
`127.0.0.1:6399` and 14 skipped against a dead port; `ruff check src/ tests/`
clean; `backstop verify --strict` 8/8. CI run `47487394768` is green across 25
jobs; only `publish to npm` is skipped, which it does without `NPM_TOKEN` on a
non-tag build. The production Vercel deployment for `709f035` is Ready.

A fourth change in this pass is packaging, not product: the sdist was 12 MB
because it carried the entire web workspace and a duplicate of `docs/assets/`.
It is now 728 KB, and the repository-wide tests skip with a reason inside an
archive that does not contain their subject. Details and the end-to-end check
are in `CHANGELOG.md`.

## Final craft audit — 2026-12-02

- **One theme across every surface.** Site, docs and console now share
  `blume-theme`; the init script migrates a legacy `backstop-theme` once.
  Marketing → docs → console continuity verified with Playwright in both
  directions, and system mode follows `prefers-color-scheme` on all surfaces.
- **Contrast.** Console first-run copy uses a new `--text-on-accent` token
  (5.43:1 light, 6.08:1 dark); `/security` sealed gateway and egress labels no
  longer dim below 4.5:1. axe-core now reports only the decorative
  `aria-hidden` footer wordmark.
- **Audit.** 52 routes × six widths with no horizontal overflow; 33/33
  interaction assertions pass after updating the probe to the shared theme key.

## What shipped

- **`web/apps/site`** — Astro 7 marketing and Blume 2 docs. Static pages for `/`,
  `/product/*` (5), `/solutions/*` (4), `/architecture/`, `/benchmarks/`,
  `/get-started/`, `/guardrails/`, `/integrations/`, `/runtime/`, `/security/`,
  `/docs/**` (18), plus 404 and API endpoints for markdown and OpenAPI.
- **`web/apps/console`** — Vite 8 MPA with 16 entry points: overview, live traces,
  requests, analytics, audit log, budgets, policies, agents, circuit breakers,
  concurrency, providers, observability, alerts, integrations, settings and playground.
- **`web/packages/tokens`** — `marketing.css` (violet identity) and `console.css`
  (same palette inside `.app-theme`, softer geometry only). Both keyed on `data-theme`;
  system mode follows the device.
- **`web/packages/typography`** — self-hosted Hubot Sans, Geist and Geist Mono via
  Fontsource variable packages.
- **`web/packages/icons`** — Hugeicons Free re-exports used by both apps.
- **Console interaction layer** — Base UI dialog/select/switch, cmdk command palette
  (Cmd/Ctrl+K, `/`, topbar trigger), TanStack Table v8 request explorer, uPlot analytics
  chart, sonner toasts, Motion page transition, and browser-local density/reduced-motion
  preferences in Settings. All scoped to `apps/console`.
- **`web/scripts`** — `prepare-content.mjs` (docs copy, GitHub link rewrite, duplicate
  title strip), `compose.mjs` (merge both dists), `verify.mjs` (route + link audit).

## Release timeline and agent contract — 2026-12-01

- `/changelog/` renders the release timeline from `apps/site/src/lib/releases.ts`
  (newest first, linked to the committed `CHANGELOG.md`), with light/dark styles,
  390px layout and jump chips. Linked from the Resources mega menu, the footer and
  the mobile nav; `changelog/` added to the required routes in `web/scripts/verify.mjs`.
- `AGENTS.md` added at the repository root: layout, boundaries, commands, the
  demo/live telemetry contract, content sources (docs, changelog, `releases.ts`),
  the documentation registry and the verification gate future sessions must run.
- `CHANGELOG.md` gained an Unreleased "The web ecosystem" section describing the
  composed build, the changelog page, telemetry gating and the console first-run path.
- Verification: `pnpm -r typecheck`, `pnpm build`, `pnpm verify` (52 pages, 35
  required routes, links resolve), `pnpm verify:workspace` (live clean, demo
  fixtures); screenshots reviewed in light, dark and at 390px.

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

## Console softness, motion and telemetry split — 2026-12-01

- `apps/console/src/styles/app-theme.css`: scoped radius tokens (`--app-r-xs` 4,
  `control` 6, `panel` 8, `popover` 10, `dialog` 12) and motion tokens (`--app-t-fast`
  100, `normal` 180, `moderate` 280; three cubic-bezier easings). Panels, KPIs, chips,
  controls, palette, select popup, toasts, nav links and the first-run card now use the
  inward radius rule; the marketing site keeps square geometry.
- Motion: press `scale(0.97)` on standalone controls, an `app-rise` entrance with a
  40/80/120 ms stagger, `scaleY` chart-bar reveal at 18 ms per column, a scaleY nav
  marker, and a Base UI select popup that animates `translate`. Reduced motion removes
  movement and keeps opacity.
- `RequestsExplorer`: the inline decision panel is now a Base UI `Dialog` slide-over
  (portal carries `.app-theme`, 280 ms drawer ease, Escape and focus return from the
  library).
- Telemetry split: `src/data/demo.ts` (fixtures) and `src/data/live.ts` (empty adapter),
  resolved by the `@workspace` alias. `src/lib/telemetry.ts` holds types and the
  re-export; 13 pages import `telemetry`. `AppShell` reads `workspace` for the badge
  ("Simulated data" or "No adapter").
- User flow: `FirstRun` panel on Overview (three steps into requests, policies and
  playground; dismissal stored in localStorage), and explanatory `EmptyState` panels on
  every data page when the live adapter has nothing to show. Skip link and mobile drawer
  focus/scroll handling added to `AppShell`.
- Production wiring: `pnpm build:production` composes the live console and is the Vercel
  build command; local `pnpm build` stays on the demo fixtures.
- Verification: `pnpm -r typecheck`, `pnpm build`, `pnpm verify`, `pnpm verify:workspace`
  (live pass `clean: 24 bundles carry no fixture sentinels`; demo pass
  `4 sentinel hits`), first-run dismissal persists across reload, live screenshots show
  the connect empty states and no badge.

## Repository hygiene — 2026-12-01

- Generated site copies left the index: `web/apps/site/public/docs/assets/` and
  `web/apps/site/public/llms.txt` are recreated by `prepare-content.mjs` on every build,
  so both are now git-ignored (verified by deleting them and rebuilding).
- The HyperFrames production workspace `videos/` (90 files: scripts, storyboards, frame
  packets, voice stems, fonts for the film and reel projects) is internal creative work
  with no references from README, docs, `.github`, `web/` or `usecases/`; it is ignored at
  the root and no longer tracked.
- `AGENTS.md` gained a "Public vs internal" subsection defining the boundary and the
  `git status --ignored` check.

## Documentation truth pass — 2026-12-02

- Removed the stale `/changelog` row from `KNOWN_LIMITATIONS.md`. The route shipped in
  `da70fef` and is linked from the nav, mega menu, footer and sitemap; the omitted-route
  table now lists only `/blog`, `/about`, `/community` and `/pricing`.
- Amended the same off-limits list in `IMPLEMENTATION_PLAN.md` so the plan and the
  limitations file agree.
- Re-checked the remaining limitation claims against the tree: `pages.yml` still targets
  `site/` as documented, and `TEST_REPORT.md`'s audit section already accounts for the
  changelog page (52 documents, 35 required routes, 35 sitemap URLs).

## Live console transport, docs fonts, zero-limitation pass — 2026-12-02

- **CORS is opt-in for the runtime snapshot.** `Dashboard(cors_origins=())` is the
  default; the CLI exposes repeatable `--cors-origin`. Preflights are answered before
  auth (204 allowed / 403 otherwise), the origin is echoed exactly and responses carry
  `Vary: Origin`. Covered by three new WSGI tests.
- **The console has a live transport.** `src/data/live.ts` polls `GET /api/snapshot`
  every 2 s with a 5 s timeout and a bearer token, maps KPIs, cumulative series,
  sessions/tenants, audit events and detection alerts onto the shared surfaces, and
  keeps honest nulls. `ConnectRuntime` writes the endpoint/token to `localStorage`;
  nothing is compiled into a bundle.
- **Preferences persist.** Density and reduced-motion moved from `sessionStorage` to
  `localStorage` and the copy says "Saved in this browser".
- **Bundle split.** The palette and Toaster are lazy-loaded; the shared console entry
  dropped from ~556 kB to 476.24 kB (154.08 kB gzip).
- **Unit tests added.** `apps/console/tests/simulation.test.ts` (6 cases) plus
  `pnpm test:unit` at the workspace root.
- **Docs typography unified.** Blume's `theme.fonts` now names Geist and Geist Mono;
  the ejected runtime's `app.css`/`data.json` were updated in place, and the build emits
  the faces, preloads and `--blume-font-*-src` mapping.
- **Stale workflows removed.** `.github/workflows/pages.yml` and `deploy.yml` pointed at
  the retired `site/`; both deleted. Vercel is the only deployment path.
- **`KNOWN_LIMITATIONS.md` now reads "No known limitations"**, with deliberate contracts
  and verification scope separated from gaps. All prior entries were either fixed by
  this pass (live transport, persistence, docs fonts, bundle size) or are contracts
  (read-only dashboard, labelled simulation, static output, omitted routes).

Verification: `pnpm -r typecheck`, `pnpm test:unit` (6/6), `pnpm build`, `pnpm verify`
(52 pages / 35 routes), `pnpm verify:workspace` (live clean, demo fixtures), production
build, and 57 Python dashboard tests.

## History

- The first iteration shipped a single Next.js static export inside `site/`. It verified
  but coupled marketing, docs, console and playground into one bundle and kept a second
  copy of the design system.
- The second iteration rebuilt the ecosystem under `web/` as an Astro + Vite workspace,
  ported the components and routes, preserved the approved violet identity (now shared by
  the console too), the
  hover mega menu, the scroll-aware nav without a progress line, and the footer structure
  the product owner asked to keep.
- Console content is a labeled deterministic fixture; the playground is a browser model.
  Nothing in the build contacts a Backstop runtime.
- The third iteration adopts the prescribed console libraries in real surfaces rather than
  prototypes: the palette, explorer, settings, analytics and feedback layer all run on
  Base UI / TanStack / cmdk / sonner / Motion / uPlot. Marketing and docs remain free of
  those dependencies.

## Open items

None. `KNOWN_LIMITATIONS.md` reads "No known limitations"; the remaining read-only
dashboard, labelled simulations, static output and omitted routes are deliberate
contracts, not gaps. The `@vitejs/plugin-react` OXC peer warning is informational and
does not affect the build or hydration.
