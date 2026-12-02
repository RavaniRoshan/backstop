import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { telemetry } from "@/lib/telemetry";

const exporters = [
  {
    id: "prometheus",
    name: "Prometheus",
    detail: "backstop-ai[metrics] with prometheus-client >=0.20",
    state: "operational",
  },
  {
    id: "otel",
    name: "OpenTelemetry",
    detail: "backstop-ai[otel] with opentelemetry-sdk >=1.20",
    state: "operational",
  },
];

export default function ObservabilityPage() {
  const events = telemetry.overview().events;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Operate"
        title="Observability"
        lede="Backstop emits metrics and an event tail. Forwarding them to a backend is your job; the repository ships a Prometheus alert rule set as a starting point."
      >
        <span className="app-chip">Prometheus · OTLP</span>
      </PageHead>

      <div className="app-grid">
        {exporters.map((exporter) => (
          <section className="app-panel" key={exporter.id} aria-labelledby={`${exporter.id}-title`}>
            <header className="app-panel-head">
              <h2 id={`${exporter.id}-title`}>{exporter.name}</h2>
              <StatusPill status={exporter.state} />
            </header>
            <p className="app-panel-note">{exporter.detail}</p>
          </section>
        ))}
      </div>

      <section className="app-panel" aria-labelledby="event-tail-title">
        <header className="app-panel-head">
          <h2 id="event-tail-title">Local event tail</h2>
          <span>Bounded in memory</span>
        </header>
        {events.length === 0 ? (
          <EmptyState title="No events recorded">
            The in-memory tail fills as enforcement decisions arrive. No runtime
            is attached, or no audit log is configured.
          </EmptyState>
        ) : (
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Agent</th>
                <th scope="col">Policy</th>
                <th scope="col">Outcome</th>
                <th scope="col">Detail</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="mono">{event.time}</td>
                  <td>
                    <strong>{event.agent}</strong>
                  </td>
                  <td className="mono">{event.policy}</td>
                  <td>
                    <StatusPill status={event.outcome} />
                  </td>
                  <td className="app-cell-note">{event.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        <p className="app-panel-note">
          The tail is a view, not a system. Export to your own stack for
          retention and alerting.
        </p>
      </section>
    </div>
  );
}
