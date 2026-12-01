import { Link } from "@/lib/link";
import { Mark } from "./Mark";
import { ThemeToggle } from "./ThemeToggle";
import { REPO, VERSION } from "@/lib/content";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Token budgets", href: "/product/budget-enforcement/" },
      { label: "Circuit breaking", href: "/product/circuit-breaking/" },
      { label: "Concurrency control", href: "/product/concurrency-control/" },
      { label: "Agent isolation", href: "/product/agent-isolation/" },
      { label: "Spend visibility", href: "/product/observability/" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "AI agents", href: "/solutions/ai-agents/" },
      { label: "Coding agents", href: "/solutions/coding-agents/" },
      { label: "Multi-agent systems", href: "/solutions/multi-agent-systems/" },
      {
        label: "Production LLM apps",
        href: "/solutions/production-llm-applications/",
      },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Quickstart", href: "/docs/" },
      { label: "Architecture", href: "/docs/architecture/" },
      { label: "Benchmarks", href: "/docs/benchmarks/" },
      { label: "Changelog", href: "/changelog/" },
      { label: "Integrations", href: "/integrations/" },
      { label: "Security", href: "/security/" },
      { label: "Playground", href: "/playground/" },
      { label: "Runtime console", href: "/dashboard/" },
      { label: "Get started", href: "/get-started/" },
    ],
  },
  {
    title: "Open source",
    links: [
      { label: "GitHub", href: REPO, external: true },
      { label: "Releases", href: `${REPO}/releases`, external: true },
      { label: "Report an issue", href: `${REPO}/issues`, external: true },
      { label: "Contributing", href: `${REPO}/blob/main/CONTRIBUTING.md`, external: true },
    ],
  },
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-main">
          <div className="footer-brand">
            <Link className="brand" href="/" aria-label="Backstop home">
              <Mark size={20} />
              Backstop
            </Link>
            <p>In-process guardrails for AI workloads.</p>
          </div>

          <nav aria-label="Footer">
            {columns.map((column) => (
              <div key={column.title}>
                <strong>{column.title}</strong>
                {column.links.map((link) =>
                  "external" in link && link.external ? (
                    <a key={link.label} href={link.href} rel="noreferrer">
                      {link.label}
                    </a>
                  ) : (
                    <Link key={link.label} href={link.href}>
                      {link.label}
                    </Link>
                  ),
                )}
              </div>
            ))}
          </nav>
        </div>

        <div className="footer-base">
          <a href={`${REPO}/blob/main/LICENSE.txt`} rel="noreferrer">
            MIT License
          </a>
          <span>Python · OpenAI · Anthropic</span>
          <ThemeToggle />
          <span className="footer-base-right">{VERSION}</span>
        </div>

        <div className="footer-signature" aria-hidden="true">
          Backstop<span>.</span>
        </div>
      </div>
    </footer>
  );
}
