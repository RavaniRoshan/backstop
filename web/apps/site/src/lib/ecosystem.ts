import type { FeatureKind } from "./content";

export type CapabilitySlug =
  | "budget-enforcement"
  | "circuit-breaking"
  | "concurrency-control"
  | "agent-isolation"
  | "observability";

export type CapabilityPage = {
  slug: CapabilitySlug;
  eyebrow: string;
  title: string;
  lede: string;
  metrics: { value: string; label: string }[];
  steps: { title: string; body: string }[];
  code?: { label: string; source: string };
  scene?: FeatureKind;
  docsHref: string;
};

export const capabilityPages: CapabilityPage[] = [
  {
    slug: "budget-enforcement",
    eyebrow: "Runtime control",
    title: "Token budget enforcement",
    lede: "Set a hard ceiling on a wrapped client. Backstop checks every request in-process before dispatch, so a runaway loop never reaches the provider.",
    metrics: [
      { value: "Before dispatch", label: "Enforcement point" },
      { value: "50,000", label: "Tokens in one wrap budget" },
      { value: "0.0972 ms", label: "p50 control path" },
    ],
    steps: [
      {
        title: "Wrap the provider client",
        body: "Pass an OpenAI or Anthropic client to Backstop.wrap with a token budget. The wrapped client keeps the provider interface you already use.",
      },
      {
        title: "Check the request",
        body: "Before any network call, Backstop compares the request against the remaining budget and the configured dollar ceiling when one is set.",
      },
      {
        title: "Reject or admit",
        body: "A request that does not fit raises BudgetExceededError. Your application can catch it and stop the agent loop instead of paying for the next call.",
      },
      {
        title: "Record the spend",
        body: "Admitted calls update the local spend ledger, which exposes per-session consumption and the remaining capacity.",
      },
    ],
    code: {
      label: "Python",
      source: `from openai import OpenAI
from backstop import Backstop

client = Backstop.wrap(
    OpenAI(),
    budget=50_000,
)`,
    },
    scene: "queue",
    docsHref: "/docs/architecture/",
  },
  {
    slug: "circuit-breaking",
    eyebrow: "Runtime control",
    title: "Circuit breaking",
    lede: "When a provider starts failing, stop sending traffic. Backstop opens the circuit on repeated errors and lets a probe decide when the provider is healthy again.",
    metrics: [
      { value: "Closed", label: "Normal traffic" },
      { value: "Open", label: "Calls paused locally" },
      { value: "Half-open", label: "Probe before recovery" },
    ],
    steps: [
      {
        title: "Track failures",
        body: "The wrapped client observes repeated provider errors and moves the circuit from closed to open.",
      },
      {
        title: "Pause locally",
        body: "While open, calls fail fast in your process instead of consuming retries and provider capacity.",
      },
      {
        title: "Probe for recovery",
        body: "A limited probe checks the provider. A success returns the circuit to closed; another failure keeps it open.",
      },
    ],
    scene: "breaker",
    docsHref: "/docs/architecture/",
  },
  {
    slug: "concurrency-control",
    eyebrow: "Runtime control",
    title: "Concurrency control",
    lede: "Keep parallel work inside a limit you chose. Critical requests take the next available slot while background work waits its turn.",
    metrics: [
      { value: "In-process", label: "Admission decision" },
      { value: "Priority", label: "Critical before background" },
      { value: "No proxy", label: "One wrap call" },
    ],
    steps: [
      {
        title: "Bound parallelism",
        body: "The wrapped client admits work up to the configured concurrency limit and holds the rest.",
      },
      {
        title: "Order by priority",
        body: "Priority admission reserves the next open slot for interactive or critical work before background batches.",
      },
      {
        title: "Release on completion",
        body: "A completed call frees its slot immediately, so the queue drains without polling or a separate scheduler.",
      },
    ],
    scene: "queue",
    docsHref: "/docs/architecture/",
  },
  {
    slug: "agent-isolation",
    eyebrow: "Runtime control",
    title: "Agent isolation",
    lede: "Give each agent or wrapped client its own budget. One worker can hit its ceiling while the rest of the system keeps working.",
    metrics: [
      { value: "Per client", label: "Independent ceiling" },
      { value: "Parent cap", label: "Hierarchical budgets" },
      { value: "Local state", label: "Per process by default" },
    ],
    steps: [
      {
        title: "Wrap each worker",
        body: "Every agent gets its own wrapped client and its own budget. Spending in one session does not drain another.",
      },
      {
        title: "Cap the family",
        body: "A parent ceiling can cover child agents, so isolated workers still share an outer limit.",
      },
      {
        title: "Choose the boundary",
        body: "Budgets stay local to the process by default. The optional Redis integration shares budgets across replicas.",
      },
    ],
    code: {
      label: "Python",
      source: `research = Backstop.wrap(OpenAI(), budget=30_000)
review = Backstop.wrap(OpenAI(), budget=20_000)`,
    },
    scene: "isolation",
    docsHref: "/docs/architecture/",
  },
  {
    slug: "observability",
    eyebrow: "Runtime control",
    title: "Spend and enforcement visibility",
    lede: "See what was admitted, what was blocked, and where the tokens went. The ledger is local; the runtime dashboard is a preview of that state.",
    metrics: [
      { value: "Ledger", label: "Per call and per session" },
      { value: "CSV", label: "Chargeback export" },
      { value: "Preview", label: "Simulated dashboard data" },
    ],
    steps: [
      {
        title: "Record decisions",
        body: "Every admitted or rejected call is attributed to a wrapped client, a budget, and the policy that decided it.",
      },
      {
        title: "Read the ledger",
        body: "The spend ledger exposes consumption by session and by feature so cost can be charged back to the right workload.",
      },
      {
        title: "Inspect the preview",
        body: "The runtime dashboard shows budgets, agent sessions, enforcement events, and provider health. Its data is simulated until a telemetry backend is connected.",
      },
    ],
    scene: "shadow",
    docsHref: "/runtime/",
  },
];

export type SolutionSlug =
  | "ai-agents"
  | "coding-agents"
  | "multi-agent-systems"
  | "production-llm-applications";

export type SolutionPage = {
  slug: SolutionSlug;
  eyebrow: string;
  title: string;
  lede: string;
  problem: string;
  points: { title: string; body: string }[];
  scenario: { label: string; steps: string[] };
  docsHref: string;
};

export const solutionPages: SolutionPage[] = [
  {
    slug: "ai-agents",
    eyebrow: "Solutions",
    title: "Agents that stop at the limit",
    lede: "Autonomous loops fail expensively. Backstop turns token budgets into a runtime boundary the agent cannot talk its way past.",
    problem:
      "An agent that retries a failing tool or re-reads the same context can spend a month of budget in an afternoon. Prompt instructions are advisory; the loop executes until something stops it.",
    points: [
      {
        title: "Hard stop, not a warning",
        body: "The budget check runs before dispatch. When the next call does not fit, it raises an error your loop can catch.",
      },
      {
        title: "One boundary per session",
        body: "Each agent session gets its own wrapped client and ceiling. Termination is per worker, not per account.",
      },
      {
        title: "Failover without retry storms",
        body: "Circuit breaking pauses calls to a failing provider so retries do not multiply the spend.",
      },
    ],
    scenario: {
      label: "Illustrative scenario",
      steps: [
        "A research agent starts with a 30,000-token budget.",
        "Its tool loop keeps issuing calls past the useful result.",
        "The next request no longer fits the remaining budget.",
        "Backstop raises BudgetExceededError before the provider is called.",
        "The application ends the loop; other agents keep running.",
      ],
    },
    docsHref: "/product/budget-enforcement/",
  },
  {
    slug: "coding-agents",
    eyebrow: "Solutions",
    title: "Long sessions with a ceiling",
    lede: "Coding agents hold context for hours. A session budget and a breaker keep a long edit loop from turning into a long invoice.",
    problem:
      "Coding sessions are long by design. The expensive failure is not the first call; it is the hundredth retry after a provider degrades or a tool keeps returning the same error.",
    points: [
      {
        title: "Session-scoped budgets",
        body: "The ceiling follows the wrapped client, so a long session is bounded without tracking usage in application code.",
      },
      {
        title: "Provider failure isolation",
        body: "A failing provider is paused locally while the agent finishes work that does not need it.",
      },
      {
        title: "Concurrency that respects the user",
        body: "Priority admission gives interactive requests the next slot ahead of background batch work.",
      },
    ],
    scenario: {
      label: "Illustrative scenario",
      steps: [
        "A coding agent opens a 50,000-token session budget.",
        "The provider starts returning errors mid-session.",
        "The circuit opens and calls fail fast in-process.",
        "The agent stops retrying, reports the failure, and preserves the remaining budget.",
      ],
    },
    docsHref: "/product/concurrency-control/",
  },
  {
    slug: "multi-agent-systems",
    eyebrow: "Solutions",
    title: "Independent workers, shared discipline",
    lede: "Separate budgets per worker, a parent ceiling for the family, and optional shared state when agents run across replicas.",
    problem:
      "Multi-agent systems multiply spending and blast radius. One misbehaving worker can exhaust a shared wallet before the orchestrator notices.",
    points: [
      {
        title: "Isolation by construction",
        body: "Each worker wraps its own client and budget. A capped worker cannot drain its neighbors.",
      },
      {
        title: "Hierarchical budgets",
        body: "A parent ceiling covers child agents, so isolation still has an outer bound.",
      },
      {
        title: "Shared budgets when needed",
        body: "Local state is the default. The optional Redis integration shares budgets across replicas.",
      },
    ],
    scenario: {
      label: "Illustrative scenario",
      steps: [
        "An orchestrator starts three workers, each with its own budget.",
        "One worker hits its ceiling and stops.",
        "The other two continue and settle under the parent cap.",
        "The ledger attributes spend to each worker.",
      ],
    },
    docsHref: "/product/agent-isolation/",
  },
  {
    slug: "production-llm-applications",
    eyebrow: "Solutions",
    title: "Guardrails for production traffic",
    lede: "Enforce limits in the request path, observe what happened, and keep provider failures from becoming application outages.",
    problem:
      "Production traffic mixes interactive requests, background jobs, and retries. Without a runtime decision point, a provider incident and a runaway job arrive at the same place: your bill and your latency.",
    points: [
      {
        title: "In-process enforcement",
        body: "The check runs inside your application before dispatch. There is no proxy to deploy or extra network hop.",
      },
      {
        title: "Explicit failure modes",
        body: "Budget exhaustion and open circuits raise typed errors, so the application decides what to degrade.",
      },
      {
        title: "Attribution",
        body: "The ledger and chargeback export map spend to the session and feature that caused it.",
      },
    ],
    scenario: {
      label: "Illustrative scenario",
      steps: [
        "Interactive and batch workloads share one provider.",
        "The provider degrades; the circuit opens for new calls.",
        "Batch work pauses while critical requests keep their slots.",
        "The provider recovers; a probe closes the circuit.",
      ],
    },
    docsHref: "/product/observability/",
  },
];

export function capabilityBySlug(slug: string) {
  return capabilityPages.find((page) => page.slug === slug);
}

export function solutionBySlug(slug: string) {
  return solutionPages.find((page) => page.slug === slug);
}
