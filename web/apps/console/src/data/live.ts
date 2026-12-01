import type { TelemetryAdapter } from "@/lib/telemetry";

export const workspace = {
  simulated: false,
  label: "Unconnected",
  detail: "no telemetry adapter",
} as const;

export const telemetry: TelemetryAdapter = {
  overview() {
    return { kpis: [], series: [], budgets: [], events: [], providers: [] };
  },
  requests() {
    return [];
  },
  budgets() {
    return [];
  },
  policies() {
    return [];
  },
  agents() {
    return [];
  },
  circuitBreakers() {
    return [];
  },
  providers() {
    return [];
  },
  series() {
    return [];
  },
  auditLog() {
    return [];
  },
  settings() {
    return [];
  },
  alerts() {
    return [];
  },
};
