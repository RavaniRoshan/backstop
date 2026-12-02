import * as source from "@workspace";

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
  provider: string | null;
  model: string | null;
  policy: string;
  outcome: Outcome;
  tokens: number | null;
  latencyMs: number | null;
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
  failures: number | null;
  threshold: number | null;
  updated: string;
};

export type AgentRow = {
  id: string;
  name: string;
  status: "running" | "capped" | "idle";
  tokens: number;
  budget: number | null;
  requests: number | null;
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

export type AlertRule = {
  id: string;
  name: string;
  condition: string;
  state: "firing" | "pending" | "inactive";
  detail: string;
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
  alerts(): AlertRule[];
}

export type WorkspaceInfo = {
  simulated: boolean;
  label: string;
  detail: string;
};

export type ConnectionConfig = {
  endpoint: string;
  token: string;
};

export const telemetry: TelemetryAdapter = source.telemetry;
export const workspace: WorkspaceInfo = source.workspace;
export const subscribe: (listener: () => void) => () => void = source.subscribe;
export const getVersion: () => number = source.getVersion;
export const readConfig: () => ConnectionConfig = source.readConfig;
export const connect: (config: ConnectionConfig) => Promise<void> = source.connect;
export const disconnect: () => void = source.disconnect;
export const ready: Promise<void> = source.ready;

