# AGENTS.md — Backstop repository

This file is the operating contract for every coding-agent session in this
repository. Read it before changing anything. If you introduce an invariant that
future sessions must honour, register it here in the same change.

## 1. What this repository is

Backstop is an in-process runtime guard for AI workloads: token and dollar
budgets, circuit breaking, adaptive concurrency, priority admission, shadow
mode, a spend ledger and observability. It ships as a Python package
(`backstop-ai`), a partial TypeScript port (`ts/backstop`), and a web ecosystem
in `web/`.

Everything web-facing lives in this one repository. There is no second site
repository, no submodule, and no duplicated app. The marketing site,
documentation, playground and runtime console compose into one static artifact.

## 2. Layout

```
src/backstop/            Python runtime (the product)
ts/                      TypeScript SDK port
docs/                    Documentation sources — the site derives from these
CHANGELOG.md             Canonical release record
AGENTS.md                This file

web/                     pnpm workspace (all web surfaces)
├── apps/site            Astro/Blume marketing site + docs  → static dist
├── apps/console         React/Vite runtime console (MPA)   → static dist
├── packages/tokens      Marketing + console design tokens
├── packages/typography  Self-hosted font stacks
├── packages/icons       Shared icon set
├── scripts/             prepare-content, compose, verify, verify-workspace
└── dist/                Composed output (git-ignored, never hand-edit)
```

## 3. Hard boundaries

- **Do not modify `src/backstop/`, `ts/`, or `tests/` for web-only work.** The
  runtime is the product; the site describes it. If a page needs a fact the
  code does not support, fix the copy — do not add a feature to justify it.
- **Never hand-edit `web/dist`, `apps/site/dist` or `apps/console/dist`.** They
  are build output. Change the source and rebuild.
- **Do not invent benchmarks, integrations, certifications, customers or
  telemetry.** Every number on the site must be reproducible from the
  repository; every integration must exist in the code.
- **One repository.** Do not move an app into a separate repo or vendored copy.
- **Do not add dependencies casually.** A library must solve a concrete
  requirement, be licence-compatible with MIT redistribution, and not duplicate
  an existing primitive. Record the decision in `DEPENDENCY_DECISIONS.md`.

### Public vs internal

The repository is public; anything committed is visible on GitHub. Keep the
boundary explicit:

- **Derived files are never committed.** `web/apps/site/public/docs/assets/`
  is copied from `docs/assets/` and `web/apps/site/public/llms.txt` from the
  root `llms.txt` by `prepare-content.mjs` on every build. Edit the source;
  the copies are git-ignored and regenerate.
- **Internal workspaces stay ignored.** `videos/` (film and reel production:
  scripts, storyboards, voice stems), `research/`, `docs/internal/`,
  `docs/planning/`, `artifacts/`, `agent/` and the agent-scratch directories
  are working material, not product. They stay on disk, not in git.
- **Session scratch never lands in the tree.** Logs, screenshots, one-shot
  patch scripts and intermediate outputs are removed or ignored before a
  commit. If a file only exists to complete one task, it does not belong in
  the repository.
- **Check before committing:** `git status --short` must show only intentional
  edits; `git status --ignored --short` is where derived files should appear.

## 4. Commands

Run everything from `web/` unless stated otherwise.

| Command | What it does |
| --- | --- |
| `pnpm install` | Install the workspace |
| `pnpm dev` | Astro dev server for the site |
| `pnpm -r typecheck` | Typecheck site and console |
| `pnpm test:unit` | Unit tests for the console simulation helpers |
| `pnpm build` | **Demo** build: site + console fixtures + compose into `dist/` |
| `pnpm build:production` | **Live** build: site + console with no fixtures + compose |
| `pnpm verify` | Route presence, required routes, internal link resolution |
| `pnpm verify:workspace` | Build live and demo, assert fixture sentinels in each |
| `pnpm preview` | Serve `web/dist` on `http://localhost:3002` |

Runtime (only if you touched Python/TS): `python -m pytest` and the package
checks in `pyproject.toml` / `ts/`. Never claim a suite passed unless you ran it.

Deep routes need a trailing slash when served statically:
`http://localhost:3002/dashboard/requests/`.

## 5. Web architecture rules

- **Tokens only.** Colours, radii, spacing, fonts and motion come from
  `packages/tokens` and CSS variables. No hardcoded hex values in components.
- **One palette, two geometries.** Marketing and console share the violet
  identity and the same semantic hex values (`--violet*`, `--surface`, status
  colours); the console applies its softer radii and compact density only under
  `.app-theme` (`--app-r-*`). A colour change lands in `marketing.css` and
  `console.css` in the same commit; geometry stays scoped.
- **Theme resolution happens before first paint.** `Base.astro` and the console
  shells set `data-theme` from `localStorage` + `prefers-color-scheme`; keep it
  that way and keep the toggle accessible. All three surfaces share the
  `blume-theme` storage key (the docs runtime hardcodes it); never introduce a
  second key. The init script migrates a legacy `backstop-theme` once.
- **Motion is restrained.** Transform/opacity, ≤ 300 ms in the console, and
  `prefers-reduced-motion` removes movement without removing content. No scroll
  hijacking beyond the site's Lenis reveal.
- **The console is an MPA.** Each route is its own `index.html` with its own
  entry in `apps/console/vite.config.ts`. Adding a console page means adding a
  folder, a route entry there, and a required route in `web/scripts/verify.mjs`.
- **Every page must survive both themes and 390 px.** Check before committing.

## 6. Telemetry modes — the demo/live split

The console resolves `@workspace` to one of two modules at build time:

- `src/data/demo.ts` — fixtures for local preview and the demo build.
- `src/data/live.ts` — the transport for production. It polls the runtime's
  read-only `GET /api/snapshot` (2 s interval, 5 s timeout, optional bearer
  token) and renders honest empty states when nothing is configured. No fixtures.

`vite build` (default) uses demo. `vite build --mode live` uses live.
`pnpm build:production` is what Vercel runs, so the deployed console is live.

Invariants for the transport:

- The runtime side is `Dashboard(cors_origins=())` by default; cross-origin
  reads require `--cors-origin`. Do not open CORS by default.
- The browser stores the endpoint and token only in `localStorage`
  (`backstop-console-endpoint`, `backstop-console-token`), written by the
  connect dialog. Never compile a secret into a bundle.
- `GET /api/snapshot` is read-only. Do not add mutation calls to the console
  without a real control-plane API and auth review.
- Do not hand-edit `web/apps/site/src/generated/{app.css,data.json}` for font or
  theme changes unless you are deliberately updating the ejected runtime; an
  ejected Blume project no longer regenerates them.

Rules:

1. Fixture sentinels `research-agent`, `batch-indexer`, `req_09f41c` and
   `budget-research` must never appear in a live bundle. `pnpm
   verify:workspace` enforces this and also proves the demo build still has
   them.
2. Any new data surface must exist in **both** modules and render an explicit
   empty state when the live adapter returns nothing. Never show sample data as
   if it were live; never present a simulation as enforcement.
3. `web/apps/site/src/pages/playground` and the site's `/playground/` are
   labelled simulations. Keep the labels.
4. If a live backend is added later, implement the transport behind
   `src/data/live.ts` — do not reintroduce fixtures into production code.

## 7. Content sources and the changelog

- **Docs:** `apps/site/scripts/prepare-content.mjs` copies `docs/*.md` into the
  site at build time and rewrites repo-relative links to GitHub. Never copy
  documentation text into a `.astro` page; edit `docs/` instead.
- **Changelog:** the repository `CHANGELOG.md` is the canonical record. The
  site route `/changelog/` mirrors it from
  `apps/site/src/lib/releases.ts`.
- **When you ship something, update all three in the same change:**
  1. `CHANGELOG.md` — add it under `## [Unreleased]` (newest subsections first).
  2. `web/apps/site/src/lib/releases.ts` — add or amend the timeline entry;
     keep newest first, use the real date, link to `CHANGELOG.md`.
  3. `web/apps/site/src/lib/content.ts` `VERSION` — when the release version
     moves (it currently matches `v0.8.0`).
- If a release ships, GitHub tags/releases are the source for its date. Do not
  guess; a `YYYY-MM` entry is acceptable only when the day is genuinely unknown.

## 8. Documentation registry

Update the document that owns the thing you changed:

| File | Owns |
| --- | --- |
| `DESIGN.md` | Tokens, typography, motion, component geometry, telemetry badges |
| `ARCHITECTURE.md` | Repo/system architecture, route ownership, data flow |
| `IMPLEMENTATION_PLAN.md` | The rebuild plan and phase structure |
| `IMPLEMENTATION_PROGRESS.md` | Dated log of what each pass delivered |
| `COMPONENT_INVENTORY.md` | Where each component lives and who consumes it |
| `DEPENDENCY_DECISIONS.md` | Adopted and rejected libraries, with reasons |
| `LICENSE_AUDIT.md` | Licence status of every bundled asset/library |
| `TEST_REPORT.md` | What was run, what passed, with commands |
| `CONTRIBUTING.md` | Setup, the test markers, how to get a Redis for the shared-budget tests, what CI runs, the PR checklist |
| `MAINTAINERS.md` | Who decides what, how a maintainer is added, review/merge rules, the release process, response expectations |
| `KNOWN_LIMITATIONS.md` | Honest gaps. It lists each genuine, unfixed gap with an owner and the first release expected to close it; a closed gap is removed and covered by a test. Do not write "No known limitations" while a gap exists. Deliberate contracts and verification scope live below that list, and are contracts, not limitations. |

A user-visible or architectural change is not finished until its document is
current.

## 9. Verification gate

Before saying "done" — and always before committing web changes:

```bash
cd web
pnpm install --frozen-lockfile
pnpm build          # first: the site's `blume:*` modules are generated here
pnpm -r typecheck
pnpm verify
pnpm verify:workspace
```

Expected signals: typecheck clean; `[verify]` reports all pages and required
routes present with links resolving; fixture gate prints a `clean:` line for the
live build and a `demo fixtures present:` line for the demo build.

If you touched Python or `tests/`, also run, from the repository root:

```bash
pytest -m "not perf" -q
BACKSTOP_TEST_REDIS_URL=redis://127.0.0.1:6379/0 pytest tests/test_redis_budget.py -v
ruff check src/ tests/
```

A **skip** in the Redis run means the shared money path was not exercised, so
the check did not happen — treat it as a failure, not as a pass. `CONTRIBUTING.md`
shows a docker command and a no-root route for starting a server. The CI job
`shared-budget` enforces the same rule: it fails when the file skips.

Then:

- Screenshot the changed pages in **light and dark**, desktop and 390 px.
- Keyboard-test anything interactive (focus trap, Escape, focus return, tab
  order) and test `prefers-reduced-motion: reduce`.
- Leave `web/dist` on the **demo** build before previewing locally; run
  `pnpm build` again after `verify:workspace` if you need the composed output.
- `git status` — remove any logs or screenshots you created that the task does
  not need.

If a check cannot run, say so explicitly. Never report unverified work as done.

## 10. Session checklist

**Start**

1. `git status` — preserve unrelated uncommitted work; never revert it.
2. Read `IMPLEMENTATION_PROGRESS.md` and `KNOWN_LIMITATIONS.md` for the current
   state.
3. Confirm which surface you are changing (site, docs, console, runtime) and
   respect the boundaries above.

**End**

1. Run the verification gate.
2. Update the owning docs, `CHANGELOG.md` and `releases.ts`.
3. Commit with a scoped message. Push to `main` only when the user asks or the
   change is already part of an approved shipping pass.
4. Report what changed, what was verified, and what remains unverified.

## 11. Deployment

- The Vercel project is linked from `web/` (`projectName: backstop-site`).
- `web/vercel.json` runs `pnpm build:production` against `dist/`.
- Production alias: `https://backstop-site-zeta.vercel.app`.
- A push to `main` triggers a production build; the deployed console is the
  live/no-adapter build, while a local `pnpm build` shows fixtures.
- `SITE_URL` sets the canonical origin for HTML, robots and sitemap. The
  compose script rewrites Blume-generated artifacts to match.
