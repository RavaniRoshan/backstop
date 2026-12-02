import { Link } from "@/lib/link";
import { ArrowRight, Github } from "@backstop/icons";

export type MenuId = "product" | "solutions" | "resources";

type MenuLink = {
  title: string;
  description?: string;
  href: string;
  external?: boolean;
};

type MenuColumn = {
  eyebrow: string;
  links: MenuLink[];
};

type MenuCard = {
  eyebrow: string;
  groups: { eyebrow?: string; links: MenuLink[] }[];
  note?: string;
};

type Menu = {
  id: MenuId;
  columns: MenuColumn[];
  card: MenuCard;
  proof?: {
    image: string;
    badge: string;
    title: string;
    href: string;
    linkLabel: string;
  };
};

const github: MenuLink = {
  title: "GitHub",
  description: "RavaniRoshan/backstop",
  href: "https://github.com/RavaniRoshan/backstop",
  external: true,
};

const menus: Record<MenuId, Menu> = {
  product: {
    id: "product",
    columns: [
      {
        eyebrow: "Agent control",
        links: [
          {
            title: "Token budgets",
            description: "A hard ceiling per session or agent.",
            href: "/product/budget-enforcement/",
          },
          {
            title: "Per-agent isolation",
            description: "Every wrapped client keeps its own budget.",
            href: "/product/agent-isolation/",
          },
          {
            title: "Hierarchical budgets",
            description: "A parent ceiling caps every child agent.",
            href: "/product/agent-isolation/",
          },
          {
            title: "Concurrency control",
            description: "Limits parallel requests in-process.",
            href: "/product/concurrency-control/",
          },
        ],
      },
      {
        eyebrow: "Traffic control",
        links: [
          {
            title: "Circuit breaking",
            description: "Trips on repeated errors, probes to recover.",
            href: "/product/circuit-breaking/",
          },
          {
            title: "Priority admission",
            description: "Critical work is admitted before background work.",
            href: "/product/concurrency-control/",
          },
          {
            title: "Retry and backoff",
            description: "Exponential backoff with jitter, owned by us.",
            href: "/product/circuit-breaking/",
          },
          {
            title: "Shadow mode",
            description: "Record what a policy blocks without enforcing it.",
            href: "/product/observability/",
          },
        ],
      },
      {
        eyebrow: "Spend control",
        links: [
          {
            title: "Spend ledger",
            description: "One priced record per completed call.",
            href: "/product/observability/",
          },
          {
            title: "Chargeback export",
            description: "A finance-grade CSV by team and feature.",
            href: "/runtime/",
          },
          {
            title: "Runaway detection",
            description: "Velocity, drift and retry amplification.",
            href: "/product/observability/",
          },
          {
            title: "Dollar budgets",
            description: "A second ceiling in dollars, priced with Decimal.",
            href: "/product/budget-enforcement/",
          },
        ],
      },
    ],
    card: {
      eyebrow: "Read the system",
      groups: [
        {
          links: [
            { title: "Quickstart", href: "/docs/" },
            { title: "Architecture", href: "/docs/architecture/" },
            { title: "Benchmarks", href: "/docs/benchmarks/" },
          ],
        },
        {
          eyebrow: "See it run",
          links: [
            { title: "Guardrails demo", href: "/guardrails/" },
            { title: "Interactive demo", href: "/runtime/" },
            { title: "Runtime console", href: "/dashboard/" },
          ],
        },
      ],
    },
  },
  solutions: {
    id: "solutions",
    columns: [
      {
        eyebrow: "Use cases",
        links: [
          { title: "Coding agents", href: "/solutions/coding-agents/" },
          { title: "Research agents", href: "/solutions/ai-agents/" },
          { title: "Multi-agent systems", href: "/solutions/multi-agent-systems/" },
          { title: "Production apps", href: "/solutions/production-llm-applications/" },
        ],
      },
      {
        eyebrow: "By workload",
        links: [
          { title: "Tool use", href: "/solutions/ai-agents/" },
          { title: "Long sessions", href: "/solutions/coding-agents/" },
          { title: "Provider failover", href: "/solutions/production-llm-applications/" },
          { title: "Observability", href: "/product/observability/" },
        ],
      },
    ],
    proof: {
      image: "/assets/terrain-640.webp",
      badge: "In-process",
      title: "0.0972 ms median control-path overhead",
      href: "/docs/benchmarks/",
      linkLabel: "Read the benchmarks",
    },
    card: {
      eyebrow: "Go deeper",
      groups: [
        {
          links: [
            { title: "Architecture", href: "/docs/architecture/" },
            { title: "Benchmarks", href: "/docs/benchmarks/" },
            { title: "Quickstart", href: "/docs/" },
          ],
        },
        {
          eyebrow: "Repository",
          links: [github],
        },
      ],
    },
  },
  resources: {
    id: "resources",
    columns: [
      {
        eyebrow: "Documentation",
        links: [
          {
            title: "Quickstart",
            description: "Install, wrap a client, set a ceiling.",
            href: "/docs/",
          },
          {
            title: "Architecture",
            description: "How the wrapper checks each request.",
            href: "/docs/architecture/",
          },
          {
            title: "Benchmarks",
            description: "Measured control-path overhead.",
            href: "/docs/benchmarks/",
          },
          {
            title: "Changelog",
            description: "Every release, in order.",
            href: "/changelog/",
          },
        ],
      },
      {
        eyebrow: "Product pages",
        links: [
          {
            title: "Guardrails",
            description: "Every check, one wrap.",
            href: "/guardrails/",
          },
          {
            title: "Runtime",
            description: "Interactive demo of the call ledger.",
            href: "/runtime/",
          },
          {
            title: "Playground",
            description: "Simulate budgets and breakers.",
            href: "/playground/",
          },
          {
            title: "Integrations",
            description: "Supported SDKs, runtimes and metrics.",
            href: "/integrations/",
          },
          {
            title: "FAQs",
            description: "Proxy mode, budgets and errors.",
            href: "/#faq",
          },
        ],
      },
      {
        eyebrow: "Why it holds",
        links: [
          {
            title: "Security",
            description: "Threat model and what stays local.",
            href: "/security/",
          },
          {
            title: "Architecture",
            description: "The request path and its guarantees.",
            href: "/architecture/",
          },
          {
            title: "Benchmarks",
            description: "Control-path cost, reproduced in the repo.",
            href: "/benchmarks/",
          },
        ],
      },
    ],
    card: {
      eyebrow: "Source",
      groups: [
        {
          links: [github],
        },
      ],
      note: "MIT licensed · Python 3.10 to 3.12",
    },
  },
};

function MenuItem({
  link,
  onNavigate,
}: {
  link: MenuLink;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      {...(link.external
        ? { target: "_blank", rel: "noreferrer noopener" }
        : {})}
    >
      <strong>{link.title}</strong>
      {link.description && <span>{link.description}</span>}
    </Link>
  );
}

export function MegaMenu({
  id,
  onNavigate,
}: {
  id: MenuId;
  onNavigate: () => void;
}) {
  const menu = menus[id];

  return (
    <div className={`mega mega--${id}`} id={`mega-${id}`}>
      <div className="shell mega-inner">
        <div className="mega-cols">
          {menu.columns.map((column) => (
            <div className="mega-col" key={column.eyebrow}>
              <p className="mega-eyebrow">{column.eyebrow}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.title}>
                    <MenuItem link={link} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {menu.proof && (
            <div className="mega-col mega-col--proof">
              <p className="mega-eyebrow">Proof</p>
              <Link
                className="mega-proof"
                href={menu.proof.href}
                onClick={onNavigate}
              >
                <span className="mega-proof-media">
                  <img src={menu.proof.image} alt="" />
                  <span className="mega-proof-badge">
                    {menu.proof.badge}
                  </span>
                </span>
                <span className="mega-proof-title">{menu.proof.title}</span>
                <span className="mega-proof-link">
                  {menu.proof.linkLabel}
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </Link>
            </div>
          )}
        </div>

        <aside className="mega-card">
          <p className="mega-eyebrow">{menu.card.eyebrow}</p>
          {menu.card.groups.map((group, index) => (
            <div className="mega-card-group" key={group.eyebrow ?? index}>
              {group.eyebrow && (
                <p className="mega-eyebrow mega-eyebrow--sub">
                  {group.eyebrow}
                </p>
              )}
              <ul>
                {group.links.map((link) => (
                  <li key={link.title}>
                    <Link
                      href={link.href}
                      onClick={onNavigate}
                      {...(link.external
                        ? { target: "_blank", rel: "noreferrer noopener" }
                        : {})}
                    >
                      {link.external && <Github size={14} aria-hidden="true" />}
                      {link.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {menu.card.note && <p className="mega-note">{menu.card.note}</p>}
        </aside>
      </div>
    </div>
  );
}
