import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/app/PageHead";

export const metadata: Metadata = {
  title: "Observability",
  description:
    "The Prometheus and OpenTelemetry surface Backstop exposes: metric names, types, labels and export paths.",
};

const metrics = [
  { name: "backstop_requests_total", type: "counter", labels: "endpoint, priority, outcome" },
  { name: "backstop_request_duration_seconds", type: "histogram", labels: "endpoint, priority" },
  { name: "backstop_budget_remaining_tokens", type: "gauge", labels: "—" },
  { name: "backstop_budget_exceeded_total", type: "counter", labels: "—" },
  { name: "backstop_tenant_budget_exceeded_total", type: "counter", labels: "tenant_id" },
  { name: "backstop_concurrency_active", type: "gauge", labels: "—" },
  { name: "backstop_concurrency_limit", type: "gauge", labels: "—" },
  { name: "backstop_aimd_changes_total", type: "counter", labels: "direction" },
  { name: "backstop_queue_depth", type: "gauge", labels: "—" },
  { name: "backstop_queue_wait_seconds", type: "histogram", labels: "priority" },
  { name: "backstop_circuit_state", type: "gauge", labels: "—" },
  { name: "backstop_circuit_trips_total", type: "counter", labels: "—" },
  { name: "backstop_retry_attempts_total", type: "counter", labels: "endpoint" },
  { name: "backstop_rate_limited_total", type: "counter", labels: "—" },
  { name: "backstop_cache_hits_total", type: "counter", labels: "—" },
  { name: "backstop_cache_semantic_hits_total", type: "counter", labels: "—" },
  { name: "backstop_fallback_attempts_total", type: "counter", labels: "—" },
  { name: "backstop_detection_signals_total", type: "counter", labels: "kind, severity" },
  { name: "backstop_detection_signal_observed", type: "histogram", labels: "kind" },
  { name: "backstop_detection_evictions_total", type: "counter", labels: "—" },
];

export default function ObservabilityPage() {
  return (
    <div className="app-page">
      <PageHead
        eyebrow="Operate"
        title="Observability"
        lede="The policy engine records every decision in-process. Prometheus is one exporter; OpenTelemetry mirrors the same series for a vendor-neutral pipeline."
      >
        <span className="app-chip">[metrics]</span>
        <span className="app-chip">[otel]</span>
      </PageHead>

      <section className="app-kpis" aria-label="Export paths">
        <article className="app-kpi">
          <p>Prometheus</p>
          <strong>:9090</strong>
          <span>start_metrics_server()</span>
        </article>
        <article className="app-kpi">
          <p>OpenTelemetry</p>
          <strong>Mirror</strong>
          <span>Same names, same labels</span>
        </article>
        <article className="app-kpi">
          <p>Built-in dashboard</p>
          <strong>In-process</strong>
          <span>No extra installed</span>
        </article>
        <article className="app-kpi">
          <p>Alert rules</p>
          <strong>6</strong>
          <span>Shipped as YAML</span>
        </article>
      </section>

      <section className="app-panel" aria-labelledby="metrics-title">
        <header className="app-panel-head">
          <h2 id="metrics-title">Metric surface</h2>
          <span>{metrics.length} series</span>
        </header>
        <div className="app-table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Metric</th>
                <th scope="col">Type</th>
                <th scope="col">Labels</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric) => (
                <tr key={metric.name}>
                  <td className="mono">{metric.name}</td>
                  <td>{metric.type}</td>
                  <td className="mono">{metric.labels}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          <code>backstop_circuit_state</code> encodes the breaker as a number:
          closed <code>0</code>, half-open <code>1</code>, open <code>2</code>.
          Prompt text, raw responses, API keys and user identifiers are never
          labels. Attribution keys stop at the ledger and the detector&rsquo;s
          internal bound.
        </p>
      </section>

      <section className="app-panel" aria-labelledby="export-title">
        <header className="app-panel-head">
          <h2 id="export-title">Enable an exporter</h2>
          <span>Python · counter and gauge</span>
        </header>
        <pre className="app-code">{`# pip install "backstop-ai[metrics]"
from backstop import Backstop, BackstopConfig
from backstop.metrics import start_metrics_server

start_metrics_server(9090)   # /metrics on localhost:9090

client = Backstop.wrap(openai_client, budget=50_000)`}</pre>
        <p className="app-code-note">
          Without the extra the recorder is a dict, not a no-op — the built-in
          dashboard still reads it from a bare install. For an ASGI app, mount{" "}
          <code>backstop.metrics.metrics_app()</code> instead of opening a port.
        </p>
      </section>

      <section className="app-panel" aria-labelledby="otel-title">
        <header className="app-panel-head">
          <h2 id="otel-title">OpenTelemetry</h2>
          <span>Vendor-neutral</span>
        </header>
        <pre className="app-code">{`# pip install "backstop-ai[otel]"
from backstop.metrics import enable_otel

enable_otel("backstop")   # mirrors counters and histograms`}</pre>
        <p className="app-code-note">
          Gauges become observable gauges backed by the last value seen in the
          process. There is no separate trace-exemplar bookkeeping: the OTel SDK
          links a metric point to the active span on its own.
        </p>
      </section>

      <p className="app-note">
        This console page is a static description of the surface. It is not
        scraping a live <code>/metrics</code> endpoint, and the numbers on other
        pages are fixture values. See{" "}
        <Link href="/docs/dashboard/">the dashboard docs</Link>,{" "}
        <Link href="/docs/alerts/">alerting</Link> and{" "}
        <Link href="/alerts/">the alert rules</Link> for the operational detail.
      </p>
    </div>
  );
}
