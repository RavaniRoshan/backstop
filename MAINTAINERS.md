# Maintainers

This file is the operational contract for whoever maintains Backstop. It exists
so the project does not depend on one person's memory: it names who decides
what, how a new maintainer joins, what a release is, and what a maintainer is
not obliged to do.

Read `AGENTS.md` first. It holds the engineering invariants; this file holds the
human process around them.

## Current maintainers

| Maintainer | GitHub | Areas |
| --- | --- | --- |
| Roshan Ravani | [@RavaniRoshan](https://github.com/RavaniRoshan) | All areas — runtime, ledger, TypeScript port, web, release |

One maintainer is a single point of failure, not a goal. The "Adding a
maintainer" section below is the intended path off it.

## What a maintainer is responsible for

- **The release gate.** Every change reaches `main` with CI green. If CI is red
  for a reason unrelated to the change, say so in the pull request rather than
  merging past it.
- **The truth of the published claims.** The site, README, PyPI description,
  `KNOWN_LIMITATIONS.md` and `backstop.capabilities` must describe what the
  released artifact actually does. When a gap closes, remove the row and add the
  test in the same change.
- **Triage.** Read new issues, label them, ask for a reproduction, close
  duplicates. Best effort — see "Response expectations".
- **Security reports.** Route them per `SECURITY.md`; do not discuss an
  unpatched vulnerability in a public issue.
- **The changelog.** `CHANGELOG.md` is the canonical release record, and
  `web/apps/site/src/lib/releases.ts` mirrors it on `/changelog/`.

A maintainer is *not* responsible for: supporting a fork, debugging a user's
application, guaranteeing uptime, or keeping a paid support channel. There is
no paid tier.

## Adding a maintainer

The bar is demonstrated work, not enthusiasm:

1. **Sustained contribution.** Several merged pull requests across more than one
   area, or one area carried end to end (a feature plus its tests, docs and
   changelog entry).
2. **Review history.** At least a few substantive reviews on other people's pull
   requests — catching a real problem counts more than approving.
3. **Agreement on the contract.** The candidate has read `AGENTS.md` and this
   file and accepts the boundaries in them, including the verification gate.
4. **A named pull request.** Add the person to the table above **and** to
   `.github/CODEOWNERS` in the same PR. The PR is the record; there is no
   private vote. Existing maintainers approve it; the candidate merges it.

Access follows the PR: write access to the repository, and the ability to
approve releases once they have shipped one release under review.

Removal is the same shape: a PR that removes the row and the CODEOWNERS entry,
with a one-line reason. Inactive maintainers (no review or commit for a year)
are moved to an "Emeritus" list rather than silently deleted, so the history of
who decided what stays legible.

## Review and merge rules

- **CI must be green** on the commit being merged. `build` is the aggregating
  job; it needs every other job, so a green `build` means the whole gate passed.
- **One approving review** for a change from someone without write access.
  Maintainers may self-merge small, low-risk changes (a typo, a docs fix, a
  dependency bump that CI validates) and should ask for review on anything that
  touches money settlement, the public API, the release workflow or the
  security posture.
- **Scope discipline.** A pull request does one thing. Unrelated cleanup belongs
  in its own PR — see `CONTRIBUTING.md`.
- **No merging a red release gate to "fix it after".** If the failure is a known
  flake, name it and link the issue; do not retry until it passes and call that
  green.
- **`main` is protected by convention, not by branch rules.** Do not force-push
  it, do not rewrite published history, and do not merge a commit you have not
  seen CI run against.

## Release process

A release is a tag. CI does the publishing; a maintainer does the bookkeeping and
then watches the result.

### 1. Prepare the tree

The version lives in four places and they must agree before the tag:

| File | Field |
| --- | --- |
| `src/backstop/__init__.py` | `__version__` — the single source `hatch` reads |
| `ts/backstop/package.json` | `version` (and its lockfile) |
| `web/apps/site/src/lib/content.ts` | `VERSION` (displayed as `vX.Y.Z`) |
| `web/apps/site/src/lib/releases.ts` | the release timeline entry |

Also:

- `CHANGELOG.md` — move the shipped items out of `## [Unreleased]` under a dated
  version heading. Newest first.
- `KNOWN_LIMITATIONS.md` — remove any gap this release closes, and add any gap
  it opens.
- `TEST_REPORT.md` — a dated section with the commands that were actually run.

If the release changes the web surfaces, run the web gate from `AGENTS.md` §9
(`pnpm install --frozen-lockfile`, `pnpm build`, `pnpm -r typecheck`,
`pnpm verify`, `pnpm verify:workspace`) and leave `web/dist` on the demo build.

### 2. Verify before tagging

```bash
python -m pytest -m "not perf" -q          # the suite, minus timing-sensitive tests
python -m pytest -m perf -q                # timing-sensitive, uninstrumented
ruff check src/ tests/
python -m backstop verify --strict
```

With a Redis reachable (`CONTRIBUTING.md` shows both a docker and a no-root
route):

```bash
BACKSTOP_TEST_REDIS_URL=redis://127.0.0.1:6379/0 pytest tests/test_redis_budget.py -v
```

A **skip** there means the shared money path was not exercised. Treat it as a
failed check for a release that claims Redis support.

### 3. Tag and publish

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

The tag triggers the `build` job, which builds and signs the sdist/wheel,
creates the GitHub release, and publishes to PyPI using `PYPI_API_TOKEN`. The
`publish to npm` job runs only when `NPM_TOKEN` is configured; otherwise it
prints a notice and the npm package is published by hand from `ts/backstop`.

After the tag:

1. Watch the run to green: `gh run list --limit 3`, then
   `gh run view <id> --json status,conclusion,jobs`.
2. Check the GitHub release lists both artifacts, their `.sigstore.json`
   bundles, and `sbom.spdx.json` plus `sbom.spdx.json.sigstore.json`.
3. Check PyPI shows the new version and that `pip install backstop-ai==X.Y.Z`
   works in an empty virtualenv.
4. Confirm the site's `/changelog/` shows the release with the correct date.

If the release fails after the tag is pushed, fix forward with a new patch tag.
Do not delete and re-push a tag that PyPI has already accepted; PyPI refuses to
reuse a version.

## Response expectations

**Best effort, no SLA.** This is an MIT-licensed project with one maintainer.
The site says there are no SLAs and that must stay true. In practice:

- Security reports: acknowledged as soon as possible, and always before public
  disclosure.
- Bug reports with a reproduction: triaged first, because they are actionable.
- Feature requests: read, labelled, and answered with a decision (accepted,
  deferred, or out of scope) rather than left open indefinitely.
- Pull requests: reviewed in the order they arrive, with the same CI bar as
  internal work.

When you cannot get to something, say so on the thread. Silence is worse than a
"not this month".

## Out of scope

These are deliberate decisions, not a backlog. Do not reopen them without new
evidence:

- A hosted control plane, SSO/SCIM, or fleet-wide policy distribution. The
  deployment model is an in-process SDK.
- Complete TypeScript parity. `ts/backstop` is a partial port; the site and
  README say so.
- Per-customer billing or contractual chargeback figures. The ledger is an
  engineering estimate until reconciled against a real statement.
- Customer logos, testimonials, savings leaderboards, or uptime claims. Nothing
  is published that the repository cannot reproduce.

## First week for a new maintainer

1. Read `AGENTS.md`, then `ARCHITECTURE.md`, then `KNOWN_LIMITATIONS.md`. They
   answer most "why is it like this" questions.
2. Run the full gate locally once (`pytest -m "not perf"`, `ruff`, and the web
   chain if you will touch `web/`). Knowing how long it takes is the point.
3. Walk one pull request from issue to merge, with an existing maintainer
   reviewing your review.
4. Read the last two release entries in `CHANGELOG.md` and the corresponding CI
   runs. That is what "shipped" looks like here.
5. Take one small fix end to end: branch, test, changelog, PR, merge.
