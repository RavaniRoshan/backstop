export const REPO = "https://github.com/RavaniRoshan/backstop";
export const VERSION = "v0.8.0";

export type FeatureKind = "isolation" | "breaker" | "queue" | "shadow";

export const features: {
  kind: FeatureKind;
  title: string;
  description: string;
  action: string;
  href: string;
}[] = [
  {
    kind: "isolation",
    title: "Agent isolation",
    href: "/product/agent-isolation/",
    description:
      "Give each wrapped client its own token budget. One agent can hit its ceiling while another keeps working.",
    action: "Run a batch",
  },
  {
    kind: "breaker",
    title: "Circuit breaking",
    href: "/product/circuit-breaking/",
    description:
      "Pause calls to a failing provider. A successful probe lets traffic through again.",
    action: "Trip the breaker",
  },
  {
    kind: "queue",
    title: "Priority admission",
    href: "/product/concurrency-control/",
    description:
      "Give critical requests the next available slot while background work stays queued.",
    action: "Queue a request",
  },
  {
    kind: "shadow",
    title: "Shadow mode",
    href: "/product/observability/",
    description:
      "See which calls a policy would block while letting the workload run.",
    action: "Test the policy",
  },
];

export const stats = [
  {
    label: "Control-path overhead",
    value: "0.0972 ms",
    note: "p50 on a 94 B payload",
  },
  {
    label: "Offline verify",
    value: "8 / 10",
    note: "calls blocked at 500 tokens",
  },
  {
    label: "Tokens saved",
    value: "2,000",
    note: "eight runaway calls prevented",
  },
  {
    label: "License",
    value: "MIT",
    note: "Python 3.10 to 3.12",
  },
];

export const faq = [
  {
    question: "Does Backstop need a proxy?",
    answer:
      "The Python SDK wrapper checks requests in your application process. Backstop also offers a separate optional proxy mode.",
  },
  {
    question: "What happens when a request exceeds the budget?",
    answer:
      "Backstop rejects the request before dispatch and raises BudgetExceededError. Your application can catch it and stop the agent loop.",
  },
  {
    question: "Can I try it without an API key?",
    answer:
      "Yes. Run backstop verify to exercise enforcement with a local mock transport. It admits two calls and blocks eight under a 500-token budget.",
  },
  {
    question: "Can I set a limit in dollars?",
    answer:
      "The Python SDK supports a dollar ceiling alongside a token ceiling. A request must fit both limits. The dollar ceiling enables the spend ledger.",
  },
  {
    question: "Do budgets span multiple processes?",
    answer:
      "Each process keeps its budgets locally by default. The optional Redis integration supports shared budgets across replicas.",
  },
  {
    question: "Which SDKs are supported?",
    answer:
      "The Python SDK wraps OpenAI and Anthropic clients. The TypeScript port covers part of the Python feature set and targets OpenAI.",
  },
];

export const resources = [
  {
    label: "Quickstart",
    href: "/docs/",
    title: "Wrap your client.",
    description:
      "Install the Python SDK, run the keyless verification, and set a token ceiling on your first request.",
  },
  {
    label: "Architecture",
    href: "/docs/architecture/",
    title: "Inside the transport.",
    description:
      "The request path, retry ownership, local session state and the provider compatibility matrix.",
  },
  {
    label: "Benchmarks",
    href: "/docs/benchmarks/",
    title: "Measure the control path.",
    description:
      "Two payload sizes, p50 and p99 overhead, the host conditions, and how to reproduce the run.",
  },
];

export const docsNav = [
  { label: "Quickstart", href: "/docs/" },
  { label: "Architecture", href: "/docs/architecture/" },
  { label: "Benchmarks", href: "/docs/benchmarks/" },
  { label: "Guardrails", href: "/guardrails/" },
  { label: "Runtime dashboard", href: "/runtime/" },
];

export const quickstartCode = {
  OpenAI: `from openai import OpenAI
from backstop import Backstop

client = Backstop.wrap(
    OpenAI(),
    budget=50_000,
)`,
  Anthropic: `from anthropic import Anthropic
from backstop import Backstop

client = Backstop.wrap(
    Anthropic(),
    budget=50_000,
)`,
};

export const installCommand = {
  OpenAI: 'pip install "backstop-ai"',
  Anthropic: 'pip install "backstop-ai[anthropic]"',
};
