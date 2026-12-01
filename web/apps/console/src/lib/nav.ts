import {
  Activity,
  BarChart3,
  Beaker,
  Bell,
  BookOpen,
  FileCode2,
  Gauge,
  Layers,
  List,
  Plug,
  Radio,
  ScrollText,
  Server,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  Zap,
} from "@backstop/icons";

export type NavLink = {
  label: string;
  href: string;
  icon: typeof Gauge;
  hint?: string;
};

export type NavSection = { label: string; links: NavLink[] };

export const CONSOLE_SECTIONS: NavSection[] = [
  {
    label: "Observe",
    links: [
      { label: "Overview", href: "/dashboard/", icon: Gauge, hint: "Runtime at a glance" },
      { label: "Live traces", href: "/dashboard/live-traces/", icon: Activity, hint: "Tail of decisions" },
      { label: "Requests", href: "/dashboard/requests/", icon: List, hint: "Decision explorer" },
      { label: "Analytics", href: "/dashboard/analytics/", icon: BarChart3, hint: "Volumes and windows" },
      { label: "Audit log", href: "/dashboard/audit-logs/", icon: ScrollText, hint: "Configuration history" },
    ],
  },
  {
    label: "Control",
    links: [
      { label: "Budgets", href: "/dashboard/budgets/", icon: Wallet, hint: "Token ceilings" },
      { label: "Policies", href: "/dashboard/policies/", icon: ShieldCheck, hint: "Enforcement rules" },
      { label: "Agents", href: "/dashboard/agents/", icon: Users, hint: "Per-agent usage" },
      { label: "Circuit breakers", href: "/dashboard/circuit-breakers/", icon: Zap, hint: "Fail-fast states" },
      { label: "Concurrency", href: "/dashboard/concurrency/", icon: Layers, hint: "Queue and capacity" },
      { label: "Providers", href: "/dashboard/providers/", icon: Server, hint: "Upstream health" },
    ],
  },
  {
    label: "Operate",
    links: [
      { label: "Observability", href: "/dashboard/observability/", icon: Radio, hint: "Exporters and sinks" },
      { label: "Alerts", href: "/dashboard/alerts/", icon: Bell, hint: "Thresholds and routes" },
      { label: "Integrations", href: "/dashboard/integrations/", icon: Plug, hint: "SDKs and providers" },
    ],
  },
  {
    label: "Simulate",
    links: [
      { label: "Playground", href: "/playground/", icon: Beaker, hint: "Deterministic simulation" },
    ],
  },
  {
    label: "Configure",
    links: [
      { label: "Settings", href: "/dashboard/settings/", icon: Settings, hint: "Console preferences" },
    ],
  },
];

export const CONSOLE_LINKS = CONSOLE_SECTIONS.flatMap((section) => section.links);

export const GUIDE_LINKS: NavLink[] = [
  { label: "Marketing site", href: "/", icon: BookOpen, hint: "backstop.dev" },
  { label: "Documentation", href: "/docs/", icon: FileCode2, hint: "Guides and reference" },
  { label: "Get started", href: "/get-started/", icon: Beaker, hint: "Install and verify" },
];

export function normalize(path: string) {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}
