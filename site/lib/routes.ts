import { getDocs } from "./docs";

export type PublishedRoute = {
  path: string;
  priority?: number;
};

const product = [
  "/product/budget-enforcement/",
  "/product/circuit-breaking/",
  "/product/concurrency-control/",
  "/product/agent-isolation/",
  "/product/observability/",
];

const solutions = [
  "/solutions/ai-agents/",
  "/solutions/coding-agents/",
  "/solutions/multi-agent-systems/",
  "/solutions/production-llm-applications/",
];

/** Derived from `docs/*.md`, so the sitemap can never drift from the rendered set. */
const docs = ["/docs/", ...getDocs().filter((doc) => doc.slug !== "index").map((doc) => `/docs/${doc.slug}/`)];

const dashboard = [
  "/dashboard/",
  "/dashboard/requests/",
  "/dashboard/budgets/",
  "/dashboard/policies/",
  "/dashboard/agents/",
  "/dashboard/circuit-breakers/",
  "/dashboard/providers/",
  "/dashboard/analytics/",
  "/dashboard/live-traces/",
  "/dashboard/concurrency/",
  "/dashboard/observability/",
  "/dashboard/alerts/",
  "/dashboard/integrations/",
  "/dashboard/audit-logs/",
  "/dashboard/settings/",
];

const marketing = [
  "/",
  "/integrations/",
  "/benchmarks/",
  "/security/",
  "/architecture/",
  "/playground/",
  "/get-started/",
  "/guardrails/",
  "/runtime/",
];

export const publishedRoutes: PublishedRoute[] = [
  ...marketing.map((path) => ({ path, priority: path === "/" ? 1 : 0.8 })),
  ...product.map((path) => ({ path, priority: 0.7 })),
  ...solutions.map((path) => ({ path, priority: 0.7 })),
  ...dashboard.map((path) => ({
    path,
    priority: path === "/dashboard/" ? 0.6 : 0.4,
  })),
  ...docs.map((path) => ({ path, priority: path === "/docs/" ? 0.8 : 0.6 })),
];

export function routeLabel(path: string) {
  if (path === "/") return "Home";
  return path
    .replace(/^\/|\/$/g, "")
    .split("/")
    .pop()!
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
