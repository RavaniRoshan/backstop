import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";

export const metadata: Metadata = {
  title: "Alerts",
  description:
    "The six alert rules Backstop ships in observability/prometheus-alerts.yml, with their expressions, hold times and severities.",
};

const rules = [
  {
    name: "BackstopBudgetExhausted",
    expr: "backstop_budget_remaining_tokens <= 0",
    hold: "2m",
    severity: "critical",
    state: "firing",
    note: "A budget has reached its ceiling. Requests are blocked before dispatch.",
  },
  {
    name: "BackstopCircuitOpen",
    expr: "backstop_circuit_state == 2",
    hold: "1m",
    severity: "warning",
    state: "inactive",
    note: "A breaker is fully open. Half-open does not trip this rule.",
  },
  {
    name: "BackstopHighQueueWait",
    expr: "histogram_quantile(0.95, sum by (le) (rate(backstop_queue_wait_seconds_bucket[5m]))) > 1",
    hold: "5m",
    severity: "warning",
    state: "inactive",
    note: "Admitted requests are waiting more than a second at p95.",
  },
  {
    name: "BackstopRetrySpike",
    expr: "sum(rate(backstop_retry_attempts_total[5m])) > 1",
    hold: "5m",
    severity: "warning",
    state: "pending",
    note: "Retries are elevated — provider errors, rate limits or timeouts.",
  },
  {
    name: "BackstopRunawaySpendSignal",
    expr: 'sum by (severity) (increase(backstop_detection_signals_total{severity="critical"}[15m])) > 0',
    hold: "1m",
    severity: "critical",
    state: "inactive",
    note: "A key crossed a detection threshold by more than 4×.",
  },
  {
    name: "BackstopDetectionKeyEvictions",
    expr: "sum(increase(backstop_detection_evictions_total[15m])) > 0",
    hold: "5m",
    severity: "warning",
    state: "inactive",
    note: "The detector dropped a key to stay inside detection_max_keys.",
  },
];

export default function AlertsPage() {
  const firing = rules.filter((rule) => rule.state === "firing").length;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Operate"
        title="Alerts"
        lede="Six rules ship with the package as a Prometheus rule file. They cover budget exhaustion, breaker state, queue pressure, retry storms and both halves of runaway-spend detection."
      >
        <span className="app-chip">{rules.length} rules</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-kpis" aria-label="Alert summary">
        <article className="app-kpi app-kpi--warning">
          <p>Firing</p>
          <strong>{firing}</strong>
          <span>Budget at ceiling</span>
        </article>
        <article className="app-kpi">
          <p>Pending</p>
          <strong>1</strong>
          <span>Inside the hold window</span>
        </article>
        <article className="app-kpi">
          <p>Inactive</p>
          <strong>{rules.length - firing - 1}</strong>
          <span>No condition met</span>
        </article>
        <article className="app-kpi">
          <p>Source</p>
          <strong>YAML</strong>
          <span>observability/prometheus-alerts.yml</span>
        </article>
      </section>

      <section className="app-panel" aria-labelledby="rules-title">
        <header className="app-panel-head">
          <h2 id="rules-title">Rule set</h2>
          <span>Evaluated against the metrics exporter</span>
        </header>
        <div className="app-table-wrap">
          <table className="app-table">
            <colgroup>
              <col style={{ width: "30%" }} />
              <col style={{ width: "38%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Alert</th>
                <th scope="col">Expression</th>
                <th scope="col">For</th>
                <th scope="col">Severity</th>
                <th scope="col">State</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.name}>
                  <td>
                    <strong>{rule.name}</strong>
                    <span className="app-rule-note">{rule.note}</span>
                  </td>
                  <td className="mono">{rule.expr}</td>
                  <td className="num">{rule.hold}</td>
                  <td>{rule.severity}</td>
                  <td>
                    <StatusPill status={rule.state} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          The two detection rules are separate on purpose. A critical signal is a
          runaway, or a threshold set too tight. An eviction is silent by
          default: the detector stops reporting on a key it dropped until that
          key refills its window.
        </p>
      </section>

      <p className="app-note">
        <strong>Simulated state.</strong> The states above are illustrative, not
        scraped from Alertmanager. Budget ceiling is taken from the same fixture
        as <Link href="/dashboard/budgets/">Budgets</Link>. See{" "}
        <Link href="/docs/alerts/">the alerting docs</Link> for wiring a real
        rule file.
      </p>
    </div>
  );
}
