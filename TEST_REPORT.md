# Test Report

All results below were produced in this workspace against `web/dist` served by
`python3 -m http.server 3002`. Local-only numbers, not field data.

## Statement coverage — 2026-12-05

| Check | Result |
|---|---|
| `PYTHONPATH=src python3 -m pytest tests/test_reconcile.py -o addopts="" -q` | 69 passed |
| `PYTHONPATH=src python3 -m pytest tests/test_cli.py -o addopts="" -q` | 74 passed |
| `PYTHONPATH=src python3 -m backstop.cli reconcile --demo` | both coverage blocks render; openai statement 29.781100 / token 29.781100 / resolved 0.040000 (0.1343%) / unresolved 29.741100; the five buckets sum to the total |
| `PYTHONPATH=src python3 -m backstop.cli reconcile --ledger … --invoice …` | coverage block after the variance table; JSON carries `coverage` with `resolved_usd` 4.000000, `unresolved_usd` 2.750000, `coverage_pct` 59.2593 |

What item J adds: `StatementCoverage`, `coverage_of` and `reconcile_statement`,
a `currency` column check on the CSV parser, the coverage block in the CLI and
the demo, and eleven tests over hand-computed figures — a statement-only model,
a credit+tax+web-search statement where none of the non-token money counts as
unresolved, a case-only name difference reported as a suspected dispute and
never netted, and the suffix refusal. The partner statement remains the external
step, recorded in `KNOWN_LIMITATIONS.md`.

## Pilot packet — 2026-12-05

| Check | Result |
|---|---|
| `PYTHONPATH=src python3 benchmarks/local_overhead.py --requests 2000 --ledger off` (×3) | 94 B p50 median **0.1196 ms**, 4 KB p50 median **0.1259 ms** |
| `PYTHONPATH=src python3 benchmarks/local_overhead.py --requests 2000 --ledger on` (×3) | 94 B p50 median **0.2550 ms**, 4 KB p50 median **0.2696 ms**; ledger share ≈ 0.13–0.14 ms |
| `ruff check src/ tests/ benchmarks/` | All checks passed |
| `git diff --stat` on `.github/workflows/ci.yml` | `build` job signs `sbom.spdx.json` and attaches it plus its bundle to the release; SBOM kept out of `dist/` |

What item I adds: `docs/pilot.md` (data flow per path, excluded scopes,
fail-closed Redis behaviour, versions, upgrade/rollback, provenance commands,
overhead, support terms), `docs/benchmark-results-2026-12-05.md` (ledger off and
on), the `--ledger` flag on `benchmarks/local_overhead.py`, and three new rows
plus one stated contract in `KNOWN_LIMITATIONS.md`. The external steps — a
partner-verified install on their infrastructure, a real failover drill — remain
recorded, not claimed.

## Playground bridge — 2026-12-05

| Check | Result |
|---|---|
| `cd web && pnpm install --frozen-lockfile` | lockfile unchanged, install clean |
| `cd web && pnpm -r typecheck` | Done for `@backstop/site` and `@backstop/console` |
| `cd web && pnpm build` | 36 indexable pages, merged `web/dist` |
| `cd web && pnpm verify` | `52 pages`, `35 required routes`, all internal links resolve |
| `cd web && pnpm verify:workspace` | live `clean: 25 bundles carry no fixture sentinels`; demo `4 sentinel hits across 1 bundle` |
| `PYTHONPATH=src python3 -m backstop incident --fixture` | Markdown report renders, source line says `local-sdk-fixture` |

The playground panel now shows the client-factory diff with the visitor's own
budget value, the one catch site, and `pip install "backstop-ai"` /
`backstop verify`. Two labels keep the claims apart: the page header chip says
`Browser model`, the panel chip says `Observed · no key`, and the panel states
that its command proves the mechanism, not the simulation's numbers. The
four-of-five first-run target is recorded in `KNOWN_LIMITATIONS.md` as
unmeasured.

## Streamed money and the Agents SDK recipe — 2026-12-05

| Check | Result |
|---|---|
| `PYTHONPATH=src pytest -m "not perf" -q` | **1547 passed, 18 skipped, 1 deselected**, exit 0 (no `BACKSTOP_TEST_REDIS_URL`, so the 14 Redis tests skip) |
| `pytest tests/test_openai_agents_adapter.py` | **8 passed** — mock transport, no key, no network |
| `BACKSTOP_TEST_REDIS_URL=redis://127.0.0.1:6399/0 pytest tests/test_redis_budget.py` | **14 passed** |
| `ruff check src/ tests/` | All checks passed |
| `PYTHONPATH=src python3 examples/openai_agents_budget.py` (no `OPENAI_API_KEY`) | prints the install hint and exits 0 without contacting a provider |

What the streaming work (`6a6e8d5`) changed: the dispatch estimate stays on
disk, the stream wrapper captures final usage once, and the terminal record is
the only one the readers count. A literal 1.0 NDJSON fixture is loaded to prove
the old format still reads. A 1 MiB buffer bound, a `stream_status` label for
cancelled/partial/missing usage, and the provider's 1-hour cache-write rate are
each covered by their own case.

What the Agents SDK recipe adds (`src/backstop/adapters/openai_agents.py`): the
wrapped async client is injected into the model path the SDK actually calls, so
the budget decision happens at the same transport as a production run. The
tests assert the denial *before dispatch* from the mock transport's own counter,
the run attribution, a healthy sibling, and no context leak between two
overlapping runs. The pinned version is `openai-agents` 0.26.2; nothing above
that is claimed.

## Shared Redis budget and maintainer handover — 2026-12-05

| Check | Result |
|---|---|
| `pytest -m "not perf" -q` (with a local Redis reachable) | **1512 passed, 8 skipped**, exit 0 |
| `BACKSTOP_TEST_REDIS_URL=redis://127.0.0.1:6399/0 pytest tests/test_redis_budget.py -q` | **14 passed** |
| Same file against a closed port (`6398`) | **14 skipped**, exit 0 — the CI job greps for exactly this and fails |
| `ruff check src/ tests/` | All checks passed |
| `PYTHONPATH=src python3 -m backstop verify --strict` | 8 passed, 0 warn, 0 failed, 0 skipped; `Status: VERIFIED` |
| `pytest tests/test_capability_contract.py -q` | 10 passed |
| `yaml.safe_load(.github/workflows/ci.yml)` | 11 jobs; `build.needs` includes `shared-budget` |
| `python3 -m build --sdist` | 728,862 bytes, from 12,029,679 before `web/` and `docs/assets/` were excluded |
| The sdist's own suite (`pytest -m "not perf"` inside the unpacked archive) | **1,520 tests, 0 failures, 31 skipped**, exit 0 |
| Wheel built from that sdist, installed into an empty environment | `backstop 0.8.0` at the venv's own `site-packages`; `python -m backstop verify --strict` → 8 passed, `Status: VERIFIED` |

Redis was installed without root: `apt-get download redis-server redis-tools
liblzf1 libjemalloc2`, `dpkg-deb -x` into `/tmp/redis-install/root`, then
`redis-server --port 6399 --save '' --appendonly no --daemonize yes` with
`LD_LIBRARY_PATH` set. Server version 7.0.15.

What the 14 tests found on first contact: a settlement that releases nothing
called `HINCRBY` with `-0`, which Redis rejects as a non-integer, so a
dollar-only reservation or a commit with no matching hold raised
`ResponseError` instead of returning "no". The Lua now guards every release
with `> 0`; `src/backstop/state_backends.py` carries the three guards and a
comment naming the reason.

Not run this round: the web gate (`pnpm …`). No file under `web/` changed —
the edits are root documents, `.github/` and the Python backend — so the
previous 2026-12-03 web results still describe the built output.

## Launch analytics wiring — 2026-12-03

| Check | Result |
|---|---|
| `cd web && pnpm -r typecheck` | Done for `@backstop/site` and `@backstop/console` |
| `cd web && pnpm build` | 36 indexable pages, 16 console entries, composed `web/dist` |
| `cd web && pnpm verify` | `52 pages`, `35 required routes`, all internal links resolve |
| `cd web && pnpm verify:workspace` | live `clean: 25 bundles carry no fixture sentinels`; demo `4 sentinel hits across 1 bundle` |

The only source change is the deferred `/_vercel/insights/script.js` tag in
`web/apps/site/src/layouts/Base.astro`. It is inert until Web Analytics is
enabled on the Vercel project; no dependency was added.

## Final craft audit, theme continuity and contrast — 2026-12-02

| Check | Result |
|---|---|
| `cd web && pnpm -r typecheck` | Done for `@backstop/site` and `@backstop/console` |
| `cd web && pnpm test:unit` | 6/6 tests pass |
| `cd web && pnpm build` | 36 indexable pages, 16 console entries, composed `web/dist` |
| `cd web && pnpm verify` | `52 pages`, `35 required routes`, all internal links resolve |
| `cd web && pnpm verify:workspace` | live `clean: 25 bundles carry no fixture sentinels`; demo `4 sentinel hits across 1 bundle` |
| Overflow sweep, 52 routes × 320/390/768/1024/1440/1920 px | zero horizontal-overflow findings |
| axe-core (WCAG 2.0–2.2 A/AA), 52 routes, both schemes, 1440 and 390 px | one remaining node: `.footer-signature`, the `aria-hidden="true"` decorative wordmark (WCAG 1.4.3 incidental/logotype exemption). Console first-run and `/security` labels were fixed. |
| Interaction suite (`/tmp/pw/interactions.mjs`, 33 assertions) | 33/33: nav and mega menu, command palette, request filters and inspector, playground export, copy buttons, docs search, theme persistence |
| Theme continuity probes | marketing → docs → console all read `blume-theme`; a fresh context with `colorScheme: dark` renders dark on all four surfaces; system mode removes the key |

Fixed in this pass:

- **Theme continuity.** The site and console stored `backstop-theme`; the Blume docs
  runtime hardcodes `blume-theme`, so a choice made on the marketing site did not reach
  `/docs/`. All three now share `blume-theme`, migrating the legacy key once before
  first paint.
- **Contrast.** The console first-run panel's eyebrow, copy and Dismiss control now use
  `--text-on-accent` (5.43:1 light, 6.08:1 dark) instead of `--muted` (4.43:1 dark).
  The `/security` sealed gateway and egress labels keep their off-state treatment at
  4.5:1 or better.

Verification scope: Chromium (Playwright) only; no screen-reader, Firefox/WebKit or
field Core Web Vitals pass was run in this environment.

## Live transport, CORS and docs fonts — 2026-12-02

Commands and results from this pass:

| Command | Result |
|---|---|
| `cd web && pnpm -r typecheck` | Done for `@backstop/site` and `@backstop/console` |
| `cd web && pnpm test:unit` | 6/6 tests pass (`apps/console/tests/simulation.test.ts`: budget ceiling, admission queue, breaker transition, determinism, slice, formatting) |
| `cd web && pnpm build` | Success; Astro reports 37 site pages, Vite 16 console entries; composed `web/dist` |
| `cd web && pnpm verify` | `52 pages`, `35 required routes`, all internal links resolve |
| `cd web && pnpm verify:workspace` | live pass `clean: 24 bundles carry no fixture sentinels`; demo pass `4 sentinel hits across 1 bundle` |
| `python3 -m pytest tests/test_dashboard_wsgi.py tests/test_dashboard_ui.py -q` | 57 passed, including CORS preflight (204/403), allowed-origin echo and `Vary: Origin` |
| `PYTHONPATH=src python3 -m backstop dashboard --help` | `--cors-origin` listed as repeatable |

Bundle after the lazy split: console `main` 476.24 kB (154.08 kB gzip), command
palette a separate 52.20 kB chunk; previously ~556 kB shared entry.

Docs fonts: after setting `theme.fonts` to Geist / Geist Mono and mapping
`--blume-font-*-src`, the build emits Geist woff2 faces, two preload links and
`--blume-font-body-src:var(--blume-ff-geist)` in the docs CSS. Verified in
`apps/site/dist/docs/index.html` and `apps/site/dist/_astro/`.

## Build — 2026-12-01

## Build

```
cd web
pnpm build
```

- `prepare-content.mjs`: 17 docs copied from `docs/*.md`, repo links rewritten, duplicate
  H1s stripped.
- Astro: **36 page(s) built in 9.68s**, including `/docs/**` (18), `/api/docs/pages/*`
  JSON, OG images and the 404 page.
- Vite console: **16 HTML entries** built in 713 ms. Largest console chunk
  `main-*.js` 547.77 kB (175.28 kB gzip); page chunks 0.06–121.15 kB
  (`requests` 121.15 / 37.65 gzip, `analytics` 55.78 / 24.00 gzip,
  `playground` 12.35 / 4.26 gzip, `settings` 5.94 / 2.27 gzip).
- `compose.mjs`: merged both dists into `web/dist`.
- Exit code 0.

```
cd web
pnpm typecheck
```

`tsc --noEmit` now runs for both the site and the console (previously the root script
matched no package). Both exit 0; the shared `@backstop/icons` package resolves React
types from its own `devDependencies`.

Known warning: `@vitejs/plugin-react@6.3.0` peer range for `oxc-transform-react`
(`>=0.152 <0.157`) against resolved `0.145.0`. Build and hydration unaffected. Vite also
warns that the shared console entry exceeds its 500 kB notice threshold; that entry now
carries the Base UI dialog, cmdk, sonner and Motion layer used by every view. It is
accepted for a `noindex` console and recorded in `KNOWN_LIMITATIONS.md`.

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

## Interaction smoke (Playwright Chromium, 1360×900 and 390×844)

Scripted browser pass against the built output, then screenshot review. Assertions:

| Check | Result |
|---|---|
| Settings switches | 2 Base UI switches render; toggling sets `data-density="compact"` and `data-motion="reduced"` on `<html>`. |
| Requests explorer | 12 fixture rows; provider filter narrows to 3 (Anthropic); column sort indicator toggles. Filter and sort state is local to the view — only the playground mirrors its configuration to the URL. |
| Analytics chart | 1 uPlot canvas; series redraws on theme change; right edge label (`22:00`) no longer clipped. |
| Command palette | Cmd/Ctrl+K opens; topbar trigger opens; filtering `budget` reduces to Budgets; Enter navigates; Escape closes. |
| Toast | Clearing filters raises “Filters cleared / Showing the full fixture window.”; no stray close control. |
| Console pages | No page errors at 390×844 for settings, requests, analytics, palette; dark palette correct at 1360. |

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
| `/dashboard/requests/` light + dark | TanStack table, provider select popup right-aligned under its trigger, filters and detail panel render. |
| `/dashboard/analytics/` light + dark | uPlot area chart with axis labels, legend and textual reading panel. |
| `/dashboard/settings/` light + dark | Console behavior panel; violet switches in checked state; compact rows. |
| Command palette, light + dark | Grouped routes, search filtering, violet selected row in dark. |
| `/playground/` | Controls, KPIs, utilization, breaker state, decision log, generated config; export toast. |
| Footer, light + dark | Legacy structure preserved: brand block, four link columns, license line, version, theme control, outsize wordmark. |
| 390 px home + console | Nav collapses to hamburger, hero stacks, console drawer opens, no horizontal scroll. |

## Local performance (homepage, 1440)

| Scheme | LCP | CLS | TTFB |
|---|---|---|---|
| Light | 372 ms | 0.0001 | 7 ms |
| Dark | 300 ms | 0.0001 | 2 ms |

Served from a local static server with no network latency; treat as a lower bound.

## Production Lighthouse — 2026-12-02

Lighthouse 12 against `https://backstop-site-zeta.vercel.app/` (mobile emulation, simulated
throttling, headless Chromium).

| Category | Score |
|---|---|
| Performance | 92 |
| Accessibility | 97 |
| Best practices | 100 |
| SEO | 100 |

FCP 1.5 s, LCP 2.5 s, CLS 0.024, TBT 240 ms, Speed Index 3.0 s, 504 kB transferred. The
single accessibility finding is the decorative `aria-hidden` footer wordmark (WCAG 1.4.3
incidental text). The pre-fix run of the same page scored 75 with LCP 5.4 s and 1.05 MB,
driven by the 730 kB hero panorama; the art-directed 184 kB mobile crop and 399 kB desktop
re-encode fixed it.

Production sweep: 59 unique internal URLs reachable from the sitemap and in-page links all
return 200; 7/7 keyboard assertions pass (mega menu opens on Enter and closes on Escape,
theme control labelled, connect dialog opens/closes with focus return, command palette
opens); `/`, `/docs`, `/dashboard`, `/changelog`, `/get-started`, `/security` and
`/benchmarks` make zero third-party network requests.

## Full web audit — 2026-12-01

Second pass over the complete built output (`web/dist`, 52 HTML documents; 51 reachable
routes crawled), run with Playwright Chromium (`chromium-1234`). Scripts live in `/tmp/pw`
and are not part of the repository.

### Route crawl — 51 routes

| Check | Result |
|---|---|
| Pages reached | 51/51 from the marketing index and console entry |
| Console errors | 0 |
| Horizontal overflow at 320/390/768/1024/1440/1920 | 0 on every route and width |
| Landmarks | exactly 1 `<h1>` and 1 `<main>` per page |
| Images | all have non-empty `alt` (decorative assets are `aria-hidden`) |
| Language | `lang="en"` on every document |
| `robots` meta | 16 `noindex` (console + machine endpoints), rest indexable |

### Accessibility (axe-core 4.10.2)

| Sweep | Scope | Violations |
|---|---|---|
| Light theme | 51 routes × 1440 |
| Dark theme | 51 console + marketing routes × 1440 |
| Mobile | 51 routes × 390 |

Only remaining finding: `.footer-signature`, the outsize decorative wordmark in the
marketing footer (17 routes, both themes). It is `aria-hidden` background artwork already
exempted by WCAG 1.4.3 for logotypes; it is intentionally the faintest element on the page.
Everything adversarial — contrast, ARIA names, scrollable regions, heading order, form
labels, duplicate IDs, focus order — is otherwise clean, with zero axe errors.

### Interaction suite (33 assertions, all passing)

Theme: three-state cycle (system → light → dark), persistence across reload, live response
to OS scheme change, no flash on load. Navigation: hides on scroll-down, reveals on
scroll-up, no progress element in the DOM. Mega menu: opens on hover, closes on Escape with
focus returned, closes on mouse-leave. Mobile drawer: opens, Escape closes. Command
palette: Ctrl/Cmd+K, filtering, Enter navigation, Escape restores focus. Requests table:
sort indicator toggles. Base UI select: arrow-key navigation. Toast on filter clear. Density
and reduced-motion switches write `data-density` / `data-motion`. Playground: preset load,
URL synchronization, JSON export downloads `backstop-simulation.json`, clear-URL action and
confirmation toast. Docs: search opens, filters, lists results, Escape dismisses (two
presses: first clears the listbox, second closes the dialog — expected combo-box behavior),
code copy writes to clipboard.

### Performance (local static server, uncompressed)

| Route | TTFB | FCP | LCP | CLS | Requests | Transfer |
|---|---|---|---|---|---|---|
| `/` | 3 ms | 380 ms | 380 ms | 0.0001 | 29 | 1503 KB |
| `/product/budget-enforcement` | 3 ms | 152 ms | 152 ms | 0.0002 | — | 675 KB |
| `/docs/quickstart` | 3 ms | 160 ms | 160 ms | — | — | 318 KB |
| `/playground` | 3 ms | 396 ms | 396 ms | — | 1 long task | 697 KB |
| `/dashboard` | 3 ms | 248 ms | 248 ms | — | 1 long task | 698 KB |

No network latency is simulated, so treat these as lower bounds. All are far inside the
LCP < 2.5 s and CLS < 0.1 targets. The two long tasks are the console entry bundle parsing
(see `KNOWN_LIMITATIONS.md`).

### SEO / discoverability

| Check | Result |
|---|---|
| Sitemap | 35 URLs, every one resolves to built output |
| Canonicals | 35/35 begin `https://backstop-site-zeta.vercel.app` |
| Internal links | 17 unique references, 0 broken |
| Structured data | 19 JSON-LD blocks, all parse |
| Open Graph | 35 `og:image` tags; `og.jpg` returns 200 (263,565 B) |
| Robots | `robots.txt` 200, allows all, declares sitemap |
| Unknown route | returns 404 |
| External scripts | 0 |

### License and dependency scan

`pnpm licenses list --json`: 802 package instances — MIT 627, ISC 64, Apache-2.0 32, rest
BSD/CC/OFL. No GPL/AGPL in the runtime graph; the only copyleft-adjacent entries are
dual-licensed (`jszip` MIT OR GPL-3.0, `elkjs` EPL-2.0 OR GPL-3.0) and sharp's LGPL-3.0
prebuilt libvips binaries, build-time only. GSAP 3.15.1 remains "Standard no-charge"
(see `LICENSE_AUDIT.md`). `khroma@2.1.0` reports license `Unknown` in metadata but ships
an MIT license file. One React version (19.3.1) in the tree; no duplicated `react`,
`motion` or `tslib`.

Secret scan: 0 matches for API-key, AWS-key and private-key patterns in the built output.
The `apiKey` hits are Blume i18n strings; the `api_key` hits are documentation samples.

## What is not tested

- Unit tests cover the simulation helpers (`pnpm test:unit`, 6 cases). There is no React
  component-test harness; component states are exercised through the rendered pages,
  browser smoke scripts and screenshot review.
- Accessibility is covered by axe-core sweeps plus manual keyboard/screenshot review, not
  by screen-reader session testing. The single documented exemption is the footer wordmark.
- No visual-regression pixel diff; screenshots are reviewed by eye.
- No cross-browser matrix beyond Chromium (the only browser in the local Playwright cache).
- No field Core Web Vitals.
- Deployment: production is Vercel (<https://backstop-site-zeta.vercel.app>). Verified live
  after deploy — landing, docs, dashboard and playground return 200, unknown paths 404,
  and canonical/robots/sitemap use the Vercel origin. CDN compression and edge cache
  behavior are not measured; local numbers remain uncompressed upper bounds.
- Console settings preferences persist in `localStorage` across reloads and are labelled
  browser-local; they are never transmitted. Toasts confirm local UI actions only.
- The live transport was tested against the runtime's WSGI snapshot with CORS enabled in
  unit tests; it was not exercised end-to-end against a browser-attached external runtime
  in this workspace.
