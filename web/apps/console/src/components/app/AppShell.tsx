
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@/lib/link";
import { usePathname } from "@/lib/link";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  Beaker,
  FlaskConical,
  Gauge,
  Github,
  Layers,
  List,
  Menu,
  Plug,
  Radio,
  ScrollText,
  Server,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
  Zap,
} from "@backstop/icons";
import { Mark } from "@/components/site/Mark";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { REPO } from "@/lib/content";

type NavLink = {
  label: string;
  href: string;
  icon: typeof Gauge;
};

type NavSection = { label: string; links: NavLink[] };

const sections: NavSection[] = [
  {
    label: "Observe",
    links: [
      { label: "Overview", href: "/dashboard/", icon: Gauge },
      { label: "Live traces", href: "/dashboard/live-traces/", icon: Activity },
      { label: "Requests", href: "/dashboard/requests/", icon: List },
      { label: "Analytics", href: "/dashboard/analytics/", icon: BarChart3 },
      { label: "Audit log", href: "/dashboard/audit-logs/", icon: ScrollText },
    ],
  },
  {
    label: "Control",
    links: [
      { label: "Budgets", href: "/dashboard/budgets/", icon: Wallet },
      { label: "Policies", href: "/dashboard/policies/", icon: ShieldCheck },
      { label: "Agents", href: "/dashboard/agents/", icon: Users },
      {
        label: "Circuit breakers",
        href: "/dashboard/circuit-breakers/",
        icon: Zap,
      },
      { label: "Concurrency", href: "/dashboard/concurrency/", icon: Layers },
      { label: "Providers", href: "/dashboard/providers/", icon: Server },
    ],
  },
  {
    label: "Operate",
    links: [
      { label: "Observability", href: "/dashboard/observability/", icon: Radio },
      { label: "Alerts", href: "/dashboard/alerts/", icon: Bell },
      { label: "Integrations", href: "/dashboard/integrations/", icon: Plug },
    ],
  },
  {
    label: "Simulate",
    links: [{ label: "Playground", href: "/playground/", icon: Beaker }],
  },
  {
    label: "Configure",
    links: [{ label: "Settings", href: "/dashboard/settings/", icon: Settings }],
  },
];

const allLinks = sections.flatMap((section) => section.links);

function normalize(path: string) {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = normalize(pathname);

  const active =
    allLinks
      .filter((link) => current.startsWith(normalize(link.href)))
      .sort((a, b) => b.href.length - a.href.length)[0] ?? allLinks[0];

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="app-theme app-frame">
      <aside className="app-side" data-open={open ? "true" : undefined}>
        <div className="app-side-head">
          <Link className="app-brand" href="/" aria-label="Backstop home">
            <Mark size={20} />
            <span>Backstop</span>
            <i>console</i>
          </Link>
          <button
            type="button"
            className="app-side-close"
            aria-label="Close console navigation"
            onClick={() => setOpen(false)}
          >
            <X size={17} />
          </button>
        </div>

        <div className="app-workspace">
          <span>Simulated workspace</span>
          <strong>local / runtime</strong>
        </div>

        <nav className="app-nav" aria-label="Console">
          {sections.map((section) => (
            <div className="app-nav-group" key={section.label}>
              <p>{section.label}</p>
              <ul>
                {section.links.map((link) => {
                  const Icon = link.icon;
                  const isActive = link === active;
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={isActive ? "page" : undefined}
                      >
                        <Icon size={15} aria-hidden="true" />
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="app-side-foot">
          <a href={REPO} rel="noreferrer">
            <Github size={14} aria-hidden="true" />
            Source repository
          </a>
          <Link href="/">
            Back to site
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="app-scrim"
          aria-label="Close console navigation"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="app-main">
        <header className="app-top">
          <button
            ref={trigger}
            type="button"
            className="app-menu"
            aria-expanded={open}
            aria-label="Open console navigation"
            onClick={() => setOpen((value) => !value)}
          >
            <Menu size={18} />
          </button>
          <p className="app-crumb">
            <span>Console</span>
            <i aria-hidden="true">/</i>
            {active.label}
          </p>
          <div className="app-top-meta">
            <ThemeToggle />
            <span className="app-sim">
              <FlaskConical size={13} aria-hidden="true" />
              Simulated data
            </span>
            <a className="app-github" href={REPO} rel="noreferrer">
              <Github size={15} aria-hidden="true" />
              <span>GitHub</span>
            </a>
          </div>
        </header>

        <main id="app-content" className="app-content">
          {children}
        </main>
      </div>
    </div>
  );
}
