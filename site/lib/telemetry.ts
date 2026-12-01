export type Outcome = "allowed" | "blocked" | "circuit_open";

export type Kpi = {
  id: string;
  label: string;
  value: string;
  detail: string;
  tone?: "accent" | "warning" | "danger";
};

export type SeriesPoint = { label: string; allowed: number; blocked: number };

export type Budget = {
  id: string;
  label: string;
  scope: string;
  limitTokens: number;
  usedTokens: number;
  status: "healthy" | "warning" | "exhausted";
};

export type RequestRow = {
  id: string;
  time: string;
  agent: string;
  provider: "OpenAI" | "Anthropic";
  model: string;
  policy: string;
  outcome: Outcome;
  tokens: number;
  latencyMs: number;
};

export type EnforcementEvent = {
  id: string;
  time: string;
  agent: string;
  policy: string;
  outcome: Outcome;
  detail: string;
};

export type ProviderHealth = {
  id: string;
  name: string;
  state: "operational" | "degraded" | "paused";
  detail: string;
  latencyMs: number;
};

export type Breaker = {
  id: string;
  name: string;
  state: "closed" | "open" | "half-open";
  failures: number;
  threshold: number;
  updated: string;
};

export type AgentRow = {
  id: string;
  name: string;
  status: "running" | "capped" | "idle";
  tokens: number;
  budget: number;
  requests: number;
};

export type PolicyRow = {
  id: string;
  name: string;
  mode: "enforce" | "shadow";
  budget: string;
  note: string;
};

export type AuditRow = {
  id: string;
  time: string;
  actor: string;
  action: string;
  target: string;
};

export type SettingRow = {
  label: string;
  value: string;
  note: string;
};

export type Overview = {
  kpis: Kpi[];
  series: SeriesPoint[];
  budgets: Budget[];
  events: EnforcementEvent[];
  providers: ProviderHealth[];
};

export interface TelemetryAdapter {
  overview(): Overview;
  requests(): RequestRow[];
  budgets(): Budget[];
  policies(): PolicyRow[];
  agents(): AgentRow[];
  circuitBreakers(): Breaker[];
  providers(): ProviderHealth[];
  series(range: "24h" | "7d" | "30d"): SeriesPoint[];
  auditLog(): AuditRow[];
  settings(): SettingRow[];
}

const series24h: SeriesPoint[] = [
  { label: "00:00", allowed: 420, blocked: 4 },
  { label: "02:00", allowed: 380, blocked: 2 },
  { label: "04:00", allowed: 310, blocked: 1 },
  { label: "06:00", allowed: 290, blocked: 2 },
  { label: "08:00", allowed: 340, blocked: 6 },
  { label: "10:00", allowed: 520, blocked: 12 },
  { label: "12:00", allowed: 780, blocked: 19 },
  { label: "14:00", allowed: 940, blocked: 24 },
  { label: "16:00", allowed: 1120, blocked: 31 },
  { label: "18:00", allowed: 1180, blocked: 28 },
  { label: "20:00", allowed: 1040, blocked: 18 },
  { label: "22:00", allowed: 880, blocked: 9 },
];

const series7d: SeriesPoint[] = [
  { label: "Mon", allowed: 6420, blocked: 88 },
  { label: "Tue", allowed: 7180, blocked: 102 },
  { label: "Wed", allowed: 6950, blocked: 94 },
  { label: "Thu", allowed: 8020, blocked: 121 },
  { label: "Fri", allowed: 8460, blocked: 134 },
  { label: "Sat", allowed: 4120, blocked: 52 },
  { label: "Sun", allowed: 3860, blocked: 43 },
];

const series30d: SeriesPoint[] = [
  { label: "Week 1", allowed: 41200, blocked: 610 },
  { label: "Week 2", allowed: 46800, blocked: 702 },
  { label: "Week 3", allowed: 44100, blocked: 658 },
  { label: "Week 4", allowed: 39400, blocked: 574 },
];

const budgets: Budget[] = [
  {
    id: "budget-research",
    label: "research-agent",
    scope: "50,000 token ceiling",
    limitTokens: 50000,
    usedTokens: 41020,
    status: "warning",
  },
  {
    id: "budget-coding",
    label: "coding-agent",
    scope: "80,000 token ceiling",
    limitTokens: 80000,
    usedTokens: 46800,
    status: "healthy",
  },
  {
    id: "budget-review",
    label: "review-agent",
    scope: "30,000 token ceiling",
    limitTokens: 30000,
    usedTokens: 12300,
    status: "healthy",
  },
  {
    id: "budget-batch",
    label: "batch-indexer",
    scope: "20,000 token ceiling",
    limitTokens: 20000,
    usedTokens: 20000,
    status: "exhausted",
  },
];

const requests: RequestRow[] = [
  {
    id: "req_09f41c",
    time: "09:41:07",
    agent: "research-agent",
    provider: "OpenAI",
    model: "gpt-4o-mini",
    policy: "budget-research",
    outcome: "allowed",
    tokens: 1842,
    latencyMs: 312,
  },
  {
    id: "req_09f3a2",
    time: "09:40:52",
    agent: "research-agent",
    provider: "OpenAI",
    model: "gpt-4o",
    policy: "budget-research",
    outcome: "blocked",
    tokens: 0,
    latencyMs: 0,
  },
  {
    id: "req_09f318",
    time: "09:40:31",
    agent: "review-agent",
    provider: "Anthropic",
    model: "claude-sonnet-4",
    policy: "budget-review",
    outcome: "allowed",
    tokens: 2140,
    latencyMs: 488,
  },
  {
    id: "req_09f2b4",
    time: "09:39:58",
    agent: "batch-indexer",
    provider: "OpenAI",
    model: "text-embedding-3-small",
    policy: "budget-batch",
    outcome: "allowed",
    tokens: 860,
    latencyMs: 44,
  },
  {
    id: "req_09f231",
    time: "09:39:22",
    agent: "review-agent",
    provider: "Anthropic",
    model: "claude-sonnet-4",
    policy: "circuit-anthropic",
    outcome: "circuit_open",
    tokens: 0,
    latencyMs: 12,
  },
  {
    id: "req_09f1c0",
    time: "09:38:44",
    agent: "research-agent",
    provider: "OpenAI",
    model: "gpt-4o-mini",
    policy: "budget-research",
    outcome: "allowed",
    tokens: 1764,
    latencyMs: 305,
  },
  {
    id: "req_09f14e",
    time: "09:38:03",
    agent: "coding-agent",
    provider: "OpenAI",
    model: "gpt-4o",
    policy: "budget-coding",
    outcome: "allowed",
    tokens: 3920,
    latencyMs: 640,
  },
  {
    id: "req_09f0d9",
    time: "09:37:41",
    agent: "coding-agent",
    provider: "OpenAI",
    model: "gpt-4o",
    policy: "concurrency-4",
    outcome: "allowed",
    tokens: 3640,
    latencyMs: 512,
  },
  {
    id: "req_09f06a",
    time: "09:37:12",
    agent: "batch-indexer",
    provider: "OpenAI",
    model: "gpt-4o-mini",
    policy: "budget-batch",
    outcome: "allowed",
    tokens: 2204,
    latencyMs: 288,
  },
  {
    id: "req_09eff1",
    time: "09:36:58",
    agent: "research-agent",
    provider: "OpenAI",
    model: "gpt-4o-mini",
    policy: "budget-research",
    outcome: "blocked",
    tokens: 0,
    latencyMs: 0,
  },
  {
    id: "req_09ef82",
    time: "09:36:31",
    agent: "coding-agent",
    provider: "OpenAI",
    model: "gpt-4o",
    policy: "concurrency-4",
    outcome: "allowed",
    tokens: 4120,
    latencyMs: 701,
  },
  {
    id: "req_09ef13",
    time: "09:36:02",
    agent: "review-agent",
    provider: "Anthropic",
    model: "claude-sonnet-4",
    policy: "budget-review",
    outcome: "allowed",
    tokens: 1980,
    latencyMs: 455,
  },
];

const providers: ProviderHealth[] = [
  {
    id: "openai",
    name: "OpenAI",
    state: "operational",
    detail: "No failures in the current window",
    latencyMs: 412,
  },
  {
    id: "anthropic",
    name: "Anthropic",
    state: "degraded",
    detail: "Circuit half-open after three failures",
    latencyMs: 688,
  },
];

const breakers: Breaker[] = [
  {
    id: "circuit-openai",
    name: "openai · gpt-4o",
    state: "closed",
    failures: 0,
    threshold: 5,
    updated: "09:41:07",
  },
  {
    id: "circuit-anthropic",
    name: "anthropic · claude-sonnet-4",
    state: "half-open",
    failures: 3,
    threshold: 3,
    updated: "09:39:22",
  },
];

const agents: AgentRow[] = [
  {
    id: "agent-research",
    name: "research-agent",
    status: "capped",
    tokens: 41020,
    budget: 50000,
    requests: 612,
  },
  {
    id: "agent-coding",
    name: "coding-agent",
    status: "running",
    tokens: 46800,
    budget: 80000,
    requests: 388,
  },
  {
    id: "agent-review",
    name: "review-agent",
    status: "running",
    tokens: 12300,
    budget: 30000,
    requests: 204,
  },
  {
    id: "agent-batch",
    name: "batch-indexer",
    status: "capped",
    tokens: 19200,
    budget: 20000,
    requests: 94,
  },
];

const policies: PolicyRow[] = [
  {
    id: "policy-budget-research",
    name: "budget-research",
    mode: "enforce",
    budget: "50,000 tokens",
    note: "Hard ceiling on the research session",
  },
  {
    id: "policy-budget-coding",
    name: "budget-coding",
    mode: "enforce",
    budget: "80,000 tokens",
    note: "Session ceiling for the coding agent",
  },
  {
    id: "policy-concurrency",
    name: "concurrency-4",
    mode: "enforce",
    budget: "4 in flight",
    note: "Priority admission for interactive calls",
  },
  {
    id: "policy-circuit",
    name: "circuit-anthropic",
    mode: "enforce",
    budget: "3 failures",
    note: "Open after three provider errors",
  },
  {
    id: "policy-shadow",
    name: "shadow-batch-cap",
    mode: "shadow",
    budget: "10,000 tokens",
    note: "Records would-block decisions without enforcing",
  },
];

const events: EnforcementEvent[] = [
  {
    id: "evt_104",
    time: "09:40:52",
    agent: "research-agent",
    policy: "budget-research",
    outcome: "blocked",
    detail: "BudgetExceededError raised before dispatch",
  },
  {
    id: "evt_103",
    time: "09:39:22",
    agent: "review-agent",
    policy: "circuit-anthropic",
    outcome: "circuit_open",
    detail: "Call rejected locally while the circuit is half-open",
  },
  {
    id: "evt_102",
    time: "09:36:58",
    agent: "research-agent",
    policy: "budget-research",
    outcome: "blocked",
    detail: "Request did not fit the remaining budget",
  },
  {
    id: "evt_101",
    time: "09:35:41",
    agent: "batch-indexer",
    policy: "shadow-batch-cap",
    outcome: "allowed",
    detail: "Shadow policy would have blocked this call",
  },
  {
    id: "evt_100",
    time: "09:34:12",
    agent: "coding-agent",
    policy: "concurrency-4",
    outcome: "allowed",
    detail: "Admitted after a priority slot freed",
  },
];

const auditLog: AuditRow[] = [
  {
    id: "aud_204",
    time: "09:41:12",
    actor: "local process",
    action: "Budget wall reached",
    target: "research-agent · budget-research",
  },
  {
    id: "aud_203",
    time: "09:39:22",
    actor: "local process",
    action: "Circuit half-open",
    target: "anthropic · circuit-anthropic",
  },
  {
    id: "aud_202",
    time: "09:37:03",
    actor: "operator",
    action: "Shadow policy evaluated",
    target: "batch-indexer · shadow-batch-cap",
  },
  {
    id: "aud_201",
    time: "09:34:58",
    actor: "local process",
    action: "Concurrency slot admitted",
    target: "coding-agent · concurrency-4",
  },
  {
    id: "aud_200",
    time: "09:30:00",
    actor: "operator",
    action: "Session started",
    target: "simulated workspace",
  },
];

const settings: SettingRow[] = [
  {
    label: "Workspace",
    value: "Simulated workspace",
    note: "Fixture data for interface review",
  },
  {
    label: "Enforcement",
    value: "In-process",
    note: "No proxy or network hop",
  },
  {
    label: "Telemetry",
    value: "Local ring buffer",
    note: "Bounded in-memory events",
  },
  {
    label: "Retention",
    value: "1 hour",
    note: "Export to your own stack for longer retention",
  },
  {
    label: "Providers",
    value: "OpenAI · Anthropic",
    note: "Wrapped clients only",
  },
  {
    label: "Shared budgets",
    value: "Redis disabled",
    note: "Budgets stay local to the process",
  },
  {
    label: "Chargeback export",
    value: "CSV",
    note: "Priced records grouped by team and feature",
  },
  {
    label: "Access",
    value: "Read-only",
    note: "No write path is exposed in this build",
  },
];

export const simulatedTelemetry: TelemetryAdapter = {
  overview() {
    return {
      kpis: [
        {
          id: "requests",
          label: "Requests · 24h",
          value: "18,420",
          detail: "Simulated fixture window",
        },
        {
          id: "blocked",
          label: "Blocked",
          value: "214",
          detail: "1.2% of requests",
          tone: "warning",
        },
        {
          id: "tokens",
          label: "Tokens consumed",
          value: "3.84M",
          detail: "Across four wrapped clients",
        },
        {
          id: "budgets",
          label: "Budgets exhausted",
          value: "1 of 4",
          detail: "batch-indexer at its ceiling",
          tone: "danger",
        },
      ],
      series: series24h,
      budgets,
      events,
      providers,
    };
  },
  requests() {
    return requests;
  },
  budgets() {
    return budgets;
  },
  policies() {
    return policies;
  },
  agents() {
    return agents;
  },
  circuitBreakers() {
    return breakers;
  },
  providers() {
    return providers;
  },
  series(range) {
    if (range === "7d") return series7d;
    if (range === "30d") return series30d;
    return series24h;
  },
  auditLog() {
    return auditLog;
  },
  settings() {
    return settings;
  },
};
