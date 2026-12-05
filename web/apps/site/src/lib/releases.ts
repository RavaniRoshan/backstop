import { REPO } from "./content";

export type ReleaseStatus = "unreleased" | "released";

export interface Release {
  version: string;
  slug: string;
  name?: string;
  /** ISO date; `YYYY-MM` is used when only the month is known. */
  date: string;
  dateLabel: string;
  status: ReleaseStatus;
  summary: string;
  highlights: string[];
  href: string;
}

const notes = `${REPO}/blob/main/CHANGELOG.md`;

/**
 * Newest first. Keep in step with the repository CHANGELOG and with
 * `VERSION` in `content.ts`; `AGENTS.md` lists the checklist.
 */
export const releases: Release[] = [
  {
    version: "Unreleased",
    slug: "unreleased",
    name: "The web ecosystem",
    date: "2026-12-01",
    dateLabel: "1 Dec 2026",
    status: "unreleased",
    summary:
      "The site, the documentation, the playground and the runtime console rebuilt as one static build, with a shared design system and honest states for every data surface.",
    highlights: [
      "The playground hands a visitor the real edit: three changed lines and one handler, the released wheel's keyless proof, and a labelled line between the browser model and observed SDK behaviour.",
      "A new marketing system: landing, product, solutions, security, benchmarks, integrations and get-started pages, with light and dark themes resolved before first paint.",
      "One violet palette across the landing page, the documentation and the runtime console, with only geometry and density scoped per surface.",
      "One theme preference shared by the site, the docs and the console, following the device when set to system.",
      "Documentation generated from the repository's own docs at build time, so the site and the source never tell different stories.",
      "A runtime console covering budgets, policies, requests, live traces, circuit breakers, concurrency, providers, alerts and settings.",
      "A deterministic playground and a first-run path that teach enforcement without pretending to be live telemetry.",
      "This changelog page: the release timeline, linked to the notes committed in the repository.",
      "A streamed request settles once at its final usage: the dispatch estimate and the terminal record are folded by the export, the reconciliation, the detector and the CLI, with a status that says whether the usage was complete, cancelled, partial or missing.",
      "A guarded OpenAI Agents SDK recipe: one wrapped client, a run label, and a denied call stopped before dispatch — proven offline against a mock provider, with the version pinned.",
      "A pilot packet (`docs/pilot.md`) a reviewer can act on: what leaves the process, the excluded scopes, the fail-closed behaviour when Redis is unreachable, supported versions, the rollback boundary, and the support terms.",
      "The release now attaches a signed SBOM alongside the artifacts, and the ledger's own cost is published with it off and on (roughly 0.13–0.14 ms per request in the dated fixture).",
      "`backstop reconcile` now states a coverage denominator: the share of the statement's token spend the ledger explains, with credits, tax and other charges kept as their own bucket instead of being counted as unexplained dollars.",
      "Two opt-in fleet prototypes, off by default: a durable webhook outbox that journals an alert before the first network call and retries it with `backstop outbox`, and a versioned policy document whose refused update leaves the last good policy in force and whose every attempt is audited by actor.",
    ],
    href: `${notes}#unreleased`,
  },
  {
    version: "0.8.0",
    slug: "0-8-0",
    name: "One Policy, Two Drivers",
    date: "2026-10-20",
    dateLabel: "20 Oct 2026",
    status: "released",
    summary:
      "Every claim the product makes becomes true. Enforcement is written once and shared by the sync and async transports, ending the drift that made AsyncOpenAI run a different guardrail.",
    highlights: [
      "Dollar budgets: a second ceiling evaluated alongside the token budget, held as Decimal end to end; a model the catalog cannot price is refused rather than admitted.",
      "The async transport now emits all seven audit decisions, and shadow-mode decisions reach the audit log instead of an empty collector.",
      "One version string, checked by a test, and real provenance and SBOM steps in CI instead of a comment that claimed them.",
      "The semantic cache is constructed for async clients rather than silently disabled.",
    ],
    href: notes,
  },
  {
    version: "0.7.0",
    slug: "0-7-0",
    date: "2026-09-27",
    dateLabel: "27 Sep 2026",
    status: "released",
    summary:
      "The spend-ledger release: record what a request actually cost, attribute it, and export a charge-back. Opt-in and off by default.",
    highlights: [
      "An immutable SpendEvent per completed request — provider, model, endpoint, priority, four token counts, latency, retries, attribution and a Decimal cost breakdown.",
      "Ambient attribution context, statement reconciliation and a charge-back export.",
      "The sdist dropped from 8.6 MB to 640 KB, and every published version string is asserted to agree.",
    ],
    href: notes,
  },
  {
    version: "0.6.0",
    slug: "0-6-0",
    date: "2026-09-18",
    dateLabel: "18 Sep 2026",
    status: "released",
    summary:
      "Published to PyPI as backstop-ai and to npm as backstop-ai. The import and the console commands are unchanged.",
    highlights: [
      "The distribution renamed to backstop-ai, with repository metadata, classifiers and keywords aligned.",
      "0.6.0 shipped to PyPI, and the GitHub Release carries the wheel and sdist.",
      "Enforcement-error propagation documented and bounded against the tested provider SDK floors.",
    ],
    href: notes,
  },
  {
    version: "0.5.0",
    slug: "0-5-0",
    name: "10× Better",
    date: "2026-08-10",
    dateLabel: "10 Aug 2026",
    status: "released",
    summary:
      "Production readiness: every claim backed by a runnable proof, stale documentation corrected, and the TypeScript SDK brought to full parity.",
    highlights: [
      "Runnable proofs for budget-exhaustion prevention, multi-agent isolation, real-provider overhead and cache savings.",
      "The gateway hardened — API keys, per-key rate limiting, a 1 MB body guard and path-traversal rejection.",
      "Cost forecasting tightens AIMD concurrency when the burn rate projects exhaustion.",
      "Concurrent stress tests prove the no-overspend invariant.",
    ],
    href: notes,
  },
  {
    version: "0.4.0",
    slug: "0-4-0",
    date: "2026-07-07",
    dateLabel: "7 Jul 2026",
    status: "released",
    summary:
      "Wedge comes in-tree: an isolation harness, a diff engine and a reporting engine for agent runs.",
    highlights: [
      "The wedge tool integrated as a package script, run with wedge run task.yaml.",
      "Per-runner worktree simulation, difflib patch scoring (converged, partial, diverged) and Markdown reports.",
      "Phase 0 trust assets: security policy, contribution guide, code of conduct and public docs.",
    ],
    href: notes,
  },
  {
    version: "0.3.0",
    slug: "0-3-0",
    date: "2026-07-07",
    dateLabel: "7 Jul 2026",
    status: "released",
    summary:
      "Tenant budgets and cost estimation, with an explicit downgrade path when a tenant's ceiling is exhausted.",
    highlights: [
      "Per-tenant budget buckets.",
      "Cost-estimation helpers.",
      "Downgrade behavior for exhausted tenant budgets.",
    ],
    href: notes,
  },
  {
    version: "0.2.0",
    slug: "0-2-0",
    date: "2026-07",
    dateLabel: "Jul 2026",
    status: "released",
    summary:
      "Streaming, middleware hooks and request timeouts — the transport surface an application actually needs.",
    highlights: [
      "Streaming handling, middleware hooks and request timeout support.",
      "Response caching and improved token counting.",
      "Dead priority_weights behavior removed.",
    ],
    href: notes,
  },
  {
    version: "0.1.0",
    slug: "0-1-0",
    date: "2026-07-04",
    dateLabel: "4 Jul 2026",
    status: "released",
    summary:
      "The first package: one wrap around the OpenAI and Anthropic SDKs, enforcing the controls in-process.",
    highlights: [
      "OpenAI SDK wrapping and Anthropic SDK compatibility.",
      "Budget enforcement, priority admission, AIMD concurrency, retry handling and circuit breaking.",
      "Metrics, CLI harness support and CI.",
    ],
    href: notes,
  },
];

export const latestRelease = releases.find(
  (release) => release.status === "released",
)!;
