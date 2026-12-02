import type {
  AgentRow,
  AlertRule,
  AuditRow,
  Breaker,
  Budget,
  ConnectionConfig,
  EnforcementEvent,
  Kpi,
  Outcome,
  Overview,
  PolicyRow,
  ProviderHealth,
  RequestRow,
  SeriesPoint,
  SettingRow,
  TelemetryAdapter,
  WorkspaceInfo,
} from "@/lib/telemetry";
import { formatNumber } from "@/lib/format";

/*
 * Live telemetry transport for the runtime dashboard.
 *
 * The runtime serves one JSON document at `${endpoint}/api/snapshot`
 * (see src/backstop/telemetry.py::build_snapshot). It is read-only: the
 * console never mutates runtime state. Polling is the whole transport.
 *
 * Connection details come from the Connect dialog / localStorage, or from
 * VITE_BACKSTOP_DASHBOARD at build time. Tokens are never compiled in.
 */

const ENDPOINT_KEY = "backstop-console-endpoint";
const TOKEN_KEY = "backstop-console-token";
const POLL_MS = 2000;
const REQUEST_TIMEOUT_MS = 5000;

type AuditEvent = {
  ts?: number;
  decision?: string;
  reason?: string;
  endpoint?: string;
  priority?: number;
  estimated_tokens?: number;
  tenant_id?: string;
  model?: string;
};

type SessionRow = {
  session_id: string;
  age_s: number;
  budget_limit: number | null;
  budget_spent: number;
  budget_remaining: number | null;
  budget_pct_used: number | null;
  circuit: string;
  concurrency_limit: number;
  concurrency_active: number;
  queued: number;
  shared_budget: boolean;
};

type TenantRow = {
  tenant_id: string;
  limit: number;
  used: number;
  reserved: number;
  remaining: number;
  pct_used: number | null;
};

type Signal = {
  kind: string;
  severity: string;
  key: string | null;
  observed: number | null;
  threshold: number | null;
  detail: string;
  occurred_at: number;
};

type Snapshot = {
  generated_at: number;
  sampled_at: number | null;
  sample_age_s: number | null;
  uptime_s: number;
  mode: string;
  sample_interval_s: number;
  window_seconds: number;
  sinks: {
    telemetry: boolean;
    prometheus: boolean;
    cost_model: string | null;
  };
  warnings: string[];
  kpi: {
    budget: {
      limit: number | null;
      spent: number | null;
      remaining: number | null;
      pct_used: number | null;
      burn_tokens_per_min: number;
      eta_seconds: number | null;
    };
    spend: {
      tokens: number | null;
      usd_lower_bound: number | null;
      prevented_usd_lower_bound: number | null;
    };
    prevention: {
      total: number;
      budget_blocked: number;
      tenant_blocked: number;
      rate_limited: number;
      circuit_open: number;
      exceptions: number;
      cache_avoided: number;
    };
    traffic: {
      requests: number;
      provider_calls: number;
      success: number;
      errors: number;
      retries: number;
      rps: number;
      provider_efficiency: number | null;
    };
    latency: {
      p50_ms: number;
      p95_ms: number;
      p99_ms: number;
      includes_provider: boolean;
    };
    concurrency: {
      active: number;
      capacity: number;
      queued: number;
    };
    cache: { hits: number; hit_rate: number | null };
    circuit: { state: string; trips: number };
    isolation: { sessions: number };
  };
  series: {
    t: number[];
    requests: number[];
    rps: number[];
    prevented: number[];
    prevented_rps: number[];
    circuit_open_rps: number[];
    provider_calls: number[];
    latency_p95_ms: number[];
    budget_remaining: (number | null)[];
    burn_tokens_per_min: number[];
    concurrency_active: number[];
  };
  detection: {
    enabled: boolean;
    shadow: boolean;
    by_kind: Record<string, number>;
    by_severity: Record<string, number>;
    recent: Signal[];
  };
  sessions: SessionRow[];
  tenants: TenantRow[];
  events: AuditEvent[];
};

type Status = "unconfigured" | "connecting" | "connected" | "error";

let snapshot: Snapshot | null = null;
let status: Status = "unconfigured";
let lastError = "";
let version = 0;
let config: ConnectionConfig = { endpoint: "", token: "" };
let timer: number | undefined;
let inFlight: AbortController | null = null;
const listeners = new Set<() => void>();
let resolveReady: () => void = () => {};

export const ready = new Promise<void>((resolve) => {
  resolveReady = resolve;
});

function readStorage(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeStorage(key: string, value: string) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    /* storage can be blocked; the connection still works for this session */
  }
}

export function readConfig(): ConnectionConfig {
  const buildEndpoint = (import.meta.env.VITE_BACKSTOP_DASHBOARD ?? "").trim();
  return {
    endpoint: readStorage(ENDPOINT_KEY) || buildEndpoint,
    token: readStorage(TOKEN_KEY),
  };
}

function normalizeEndpoint(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

export function getVersion(): number {
  return version;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  version += 1;
  for (const listener of listeners) listener();
}

export function connect(next: ConnectionConfig): Promise<void> {
  config = {
    endpoint: normalizeEndpoint(next.endpoint),
    token: next.token.trim(),
  };
  writeStorage(ENDPOINT_KEY, config.endpoint);
  writeStorage(TOKEN_KEY, config.token);
  stopPolling();
  snapshot = null;
  lastError = "";
  status = config.endpoint ? "connecting" : "unconfigured";
  emit();
  return refresh();
}

export function disconnect() {
  stopPolling();
  snapshot = null;
  lastError = "";
  status = "unconfigured";
  emit();
}

async function requestSnapshot(): Promise<void> {
  if (!config.endpoint) return;
  inFlight?.abort();
  const controller = new AbortController();
  inFlight = controller;
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (config.token) headers.Authorization = `Bearer ${config.token}`;
    const response = await fetch(`${config.endpoint}/api/snapshot`, {
      headers,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      lastError =
        response.status === 401
          ? "401 — check the bearer token"
          : `${response.status} ${response.statusText}`;
      status = "error";
    } else {
      snapshot = (await response.json()) as Snapshot;
      status = "connected";
      lastError = "";
    }
  } catch (error) {
    status = "error";
    lastError =
      error instanceof DOMException && error.name === "AbortError"
        ? "request timed out"
        : error instanceof Error
          ? error.message
          : "request failed";
  } finally {
    window.clearTimeout(timeout);
    if (inFlight === controller) inFlight = null;
    emit();
  }
}

export async function refresh(): Promise<void> {
  if (!config.endpoint) {
    status = "unconfigured";
    emit();
    return;
  }
  await requestSnapshot();
  if (!timer && status === "connected") startPolling();
  else if (status === "error" && !timer) {
    // One retry loop is enough: a failed first attempt should not give up
    // forever, but it must not hammer a dead host either.
    startPolling();
  }
}

function startPolling() {
  if (timer || typeof window === "undefined") return;
  timer = window.setInterval(() => {
    if (document.visibilityState === "visible") void requestSnapshot();
  }, POLL_MS);
}

function stopPolling() {
  if (timer) {
    window.clearInterval(timer);
    timer = undefined;
  }
}

if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && config.endpoint) {
      void requestSnapshot();
    }
  });
}

function clock(seconds: number): string {
  const date = new Date(seconds * 1000);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function hostOf(endpoint: string): string {
  return endpoint.replace(/^https?:\/\//, "");
}

function outcomeOf(event: AuditEvent): Outcome {
  const text = `${event.decision ?? ""} ${event.reason ?? ""}`.toLowerCase();
  if (text.includes("circuit")) return "circuit_open";
  if (/deny|denied|block|throttle|exceed|shadow/.test(text)) return "blocked";
  return "allowed";
}

function budgetState(pct: number | null): Budget["status"] {
  if (pct === null) return "healthy";
  if (pct >= 100) return "exhausted";
  if (pct >= 80) return "warning";
  return "healthy";
}

function circuitLabel(value: string): Breaker["state"] {
  if (value === "open" || value === "half-open") return value;
  return "closed";
}

function windowSeries(): SeriesPoint[] {
  if (!snapshot) return [];
  const { t, requests, prevented } = snapshot.series;
  if (t.length === 0) return [];
  const lastT = t[t.length - 1];
  const base = snapshot.sampled_at ?? Date.now() / 1000;
  const take = Math.min(48, t.length);
  const start = t.length - take;
  const points: SeriesPoint[] = [];
  for (let index = start; index < t.length; index += 1) {
    const previous = index > 0 ? index - 1 : index;
    points.push({
      label: clock(base - (lastT - t[index])),
      allowed: Math.max(0, requests[index] - requests[previous]),
      blocked: Math.max(0, prevented[index] - prevented[previous]),
    });
  }
  return points;
}

function requestRows(): RequestRow[] {
  if (!snapshot) return [];
  return snapshot.events.map((event, index) => ({
    id: `evt_${Math.round((event.ts ?? 0) * 1000)}_${index}`,
    time: event.ts ? clock(event.ts) : "—",
    agent: event.tenant_id ?? "process",
    provider: null,
    model: event.model ?? null,
    policy: event.reason ?? event.decision ?? "decision",
    outcome: outcomeOf(event),
    tokens: event.estimated_tokens ?? null,
    latencyMs: null,
  }));
}

function eventRows(limit?: number): EnforcementEvent[] {
  const rows = requestRows();
  return (limit ? rows.slice(0, limit) : rows).map((row) => ({
    id: row.id,
    time: row.time,
    agent: row.agent,
    policy: row.policy,
    outcome: row.outcome,
    detail: row.model ? `model ${row.model}` : "no model recorded",
  }));
}

function budgetRows(): Budget[] {
  if (!snapshot) return [];
  const rows: Budget[] = snapshot.sessions
    .filter((session) => session.budget_limit !== null)
    .map((session) => ({
      id: session.session_id,
      label: session.session_id,
      scope: `${session.concurrency_limit} slots`,
      limitTokens: session.budget_limit ?? 0,
      usedTokens: session.budget_spent,
      status: budgetState(session.budget_pct_used),
    }));
  for (const tenant of snapshot.tenants) {
    if (!tenant.limit) continue;
    rows.push({
      id: `tenant:${tenant.tenant_id}`,
      label: tenant.tenant_id,
      scope: "tenant bucket",
      limitTokens: tenant.limit,
      usedTokens: tenant.used,
      status: budgetState(tenant.pct_used),
    });
  }
  if (rows.length === 0) {
    const budget = snapshot.kpi.budget;
    if (budget.limit !== null && budget.remaining !== null) {
      rows.push({
        id: "fleet",
        label: "All sessions",
        scope: "fleet aggregate",
        limitTokens: budget.limit,
        usedTokens: budget.spent ?? budget.limit - budget.remaining,
        status: budgetState(budget.pct_used),
      });
    }
  }
  return rows;
}

function providerRows(): ProviderHealth[] {
  if (!snapshot) return [];
  const traffic = snapshot.kpi.traffic;
  if (traffic.provider_calls === 0) return [];
  return [
    {
      id: "upstream",
      name: "Upstream providers",
      state: traffic.errors > 0 ? "degraded" : "operational",
      detail: `${formatNumber(traffic.provider_calls)} calls · ${formatNumber(
        traffic.success,
      )} ok · ${formatNumber(traffic.errors)} errors · ${formatNumber(
        traffic.retries,
      )} retries`,
      latencyMs: Math.round(snapshot.kpi.latency.p95_ms),
    },
  ];
}

function agentRows(): AgentRow[] {
  if (!snapshot) return [];
  return snapshot.sessions.map((session) => {
    const pct = session.budget_pct_used ?? 0;
    const idle =
      session.budget_spent === 0 &&
      session.concurrency_active === 0 &&
      session.queued === 0;
    const status =
      session.circuit === "open" || pct >= 100
        ? "capped"
        : idle
          ? "idle"
          : "running";
    return {
      id: session.session_id,
      name: session.session_id,
      status,
      tokens: session.budget_spent,
      budget: session.budget_limit,
      requests: null,
    };
  });
}

function breakerRows(): Breaker[] {
  if (!snapshot) return [];
  return snapshot.sessions.map((session) => ({
    id: session.session_id,
    name: session.session_id,
    state: circuitLabel(session.circuit),
    failures: null,
    threshold: null,
    updated: `${Math.round(session.age_s)}s ago`,
  }));
}

function alertRows(): AlertRule[] {
  if (!snapshot) return [];
  return snapshot.detection.recent.slice(0, 12).map((signal, index) => ({
    id: `${signal.kind}_${signal.occurred_at}_${index}`,
    name: signal.kind.replaceAll("_", " "),
    condition:
      signal.observed !== null && signal.threshold !== null
        ? `${formatNumber(signal.observed)} vs ${formatNumber(signal.threshold)}`
        : signal.key
          ? `key ${signal.key}`
          : "detector signal",
    state:
      signal.severity === "critical" || signal.severity === "error"
        ? "firing"
        : signal.severity === "warning" || signal.severity === "warn"
          ? "pending"
          : "inactive",
    detail: signal.detail,
  }));
}

function settingRows(): SettingRow[] {
  const endpoint = config.endpoint
    ? `${hostOf(config.endpoint)}/api/snapshot`
    : "not configured";
  if (!snapshot) {
    return [
      {
        label: "Snapshot endpoint",
        value: endpoint,
        note:
          status === "error"
            ? lastError
            : "open Connect to attach a runtime; the console polls every 2s",
      },
    ];
  }
  return [
    {
      label: "Snapshot endpoint",
      value: endpoint,
      note: `${snapshot.mode} mode · sampled ${Math.round(snapshot.sample_age_s ?? 0)}s ago`,
    },
    {
      label: "Window",
      value: `${Math.round(snapshot.window_seconds)}s of samples`,
      note: `${snapshot.sample_interval_s}s interval · uptime ${Math.round(snapshot.uptime_s)}s`,
    },
    {
      label: "Telemetry sink",
      value: snapshot.sinks.telemetry ? "attached" : "none",
      note: `Prometheus ${snapshot.sinks.prometheus ? "on" : "off"} · cost model ${
        snapshot.sinks.cost_model ?? "none"
      }`,
    },
    {
      label: "Audit log",
      value: snapshot.warnings.length > 0 ? "attention" : "configured",
      note:
        snapshot.warnings[0] ??
        "enforcement events are read from the configured audit tail",
    },
  ];
}

export const workspace: WorkspaceInfo = {
  simulated: false,
  get label() {
    if (status === "connected") return "Live runtime";
    if (status === "connecting") return "Connecting…";
    if (status === "error") return "Connection failed";
    return "Not connected";
  },
  get detail() {
    if (!config.endpoint) return "no endpoint configured";
    if (status === "error") return lastError || hostOf(config.endpoint);
    return hostOf(config.endpoint);
  },
};

export const telemetry: TelemetryAdapter = {
  overview(): Overview {
    if (!snapshot) {
      return { kpis: [], series: [], budgets: [], events: [], providers: [] };
    }
    const { kpi } = snapshot;
    const kpis: Kpi[] = [
      {
        id: "budget",
        label: "Budget remaining",
        value:
          kpi.budget.remaining === null
            ? "unbounded"
            : formatNumber(kpi.budget.remaining),
        detail:
          kpi.budget.pct_used === null
            ? "no bounded session"
            : `${kpi.budget.pct_used}% of ${formatNumber(
                kpi.budget.limit ?? 0,
              )} tokens`,
        tone:
          kpi.budget.pct_used !== null && kpi.budget.pct_used >= 80
            ? "warning"
            : undefined,
      },
      {
        id: "requests",
        label: "Requests admitted",
        value: formatNumber(kpi.traffic.requests),
        detail: `${kpi.traffic.rps}/s · ${formatNumber(
          kpi.traffic.provider_calls,
        )} provider calls`,
        tone: "accent",
      },
      {
        id: "prevented",
        label: "Prevented",
        value: formatNumber(kpi.prevention.total),
        detail: `${kpi.prevention.budget_blocked} budget · ${kpi.prevention.circuit_open} circuit · ${kpi.prevention.rate_limited} rate`,
        tone: kpi.prevention.total > 0 ? "danger" : undefined,
      },
      {
        id: "spend",
        label: "Tokens spent",
        value:
          kpi.spend.tokens === null ? "—" : formatNumber(kpi.spend.tokens),
        detail:
          kpi.spend.usd_lower_bound === null
            ? "no cost model configured"
            : `$${kpi.spend.usd_lower_bound.toFixed(4)} lower bound`,
      },
      {
        id: "sessions",
        label: "Sessions",
        value: formatNumber(kpi.isolation.sessions),
        detail: `${kpi.concurrency.active}/${kpi.concurrency.capacity} slots · ${kpi.concurrency.queued} queued`,
      },
    ];
    return {
      kpis,
      series: windowSeries(),
      budgets: budgetRows(),
      events: eventRows(5),
      providers: providerRows(),
    };
  },
  requests() {
    return requestRows();
  },
  budgets() {
    return budgetRows();
  },
  policies(): PolicyRow[] {
    // The snapshot does not export configured policies. Deriving them from
    // decisions would invent a policy list, so the view stays empty.
    return [];
  },
  agents() {
    return agentRows();
  },
  circuitBreakers() {
    return breakerRows();
  },
  providers() {
    return providerRows();
  },
  series() {
    // The runtime keeps one rolling window; every range selector reads it.
    return windowSeries();
  },
  auditLog(): AuditRow[] {
    return requestRows().map((row) => ({
      id: row.id,
      time: row.time,
      actor: row.agent,
      action: row.policy,
      target: row.model ?? "provider",
    }));
  },
  settings() {
    return settingRows();
  },
  alerts() {
    return alertRows();
  },
};

async function boot() {
  config = readConfig();
  if (!config.endpoint) {
    status = "unconfigured";
    resolveReady();
    return;
  }
  status = "connecting";
  emit();
  await requestSnapshot();
  startPolling();
  resolveReady();
}

void boot();
