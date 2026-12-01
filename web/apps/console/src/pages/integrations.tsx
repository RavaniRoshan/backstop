import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";

const integrations = [
  {
    id: "openai",
    name: "OpenAI Python",
    pkg: "openai >=2.37,<4",
    status: "Wrapped",
  },
  {
    id: "anthropic",
    name: "Anthropic Python",
    pkg: "anthropic >=0.98,<2",
    status: "Wrapped",
  },
  {
    id: "prometheus",
    name: "Prometheus",
    pkg: "backstop-ai[metrics]",
    status: "Metrics export",
  },
  {
    id: "otel",
    name: "OpenTelemetry",
    pkg: "backstop-ai[otel]",
    status: "Metrics export",
  },
  {
    id: "proxy",
    name: "HTTP proxy mode",
    pkg: "backstop serve",
    status: "Optional",
  },
  {
    id: "redis",
    name: "Redis budgets",
    pkg: "backstop-ai[redis]",
    status: "Optional",
  },
  {
    id: "ts",
    name: "OpenAI TypeScript",
    pkg: "backstop-ai on npm",
    status: "Partial port",
  },
];

const toneFor: Record<string, string> = {
  Wrapped: "allowed",
  "Metrics export": "operational",
  Optional: "pending",
  "Partial port": "warning",
};

export default function IntegrationsPage() {
  return (
    <div className="app-page">
      <PageHead
        eyebrow="Operate"
        title="Integrations"
        lede="What the console can read from a wrapped runtime, and what stays outside the product boundary. Only listed integrations exist."
      >
        <span className="app-chip">{integrations.length} integrations</span>
        <span className="app-chip app-chip--warn">Read-only</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="integration-title">
        <header className="app-panel-head">
          <h2 id="integration-title">Support matrix</h2>
          <span>Pinned ranges</span>
        </header>
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Integration</th>
                <th scope="col">Package</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {integrations.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.name}</strong>
                  </td>
                  <td className="mono">{row.pkg}</td>
                  <td>
                    <StatusPill status={row.status} tone={toneFor[row.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          No hosted control plane and no central key store. Provider keys follow
          your existing application configuration.
        </p>
      </section>
    </div>
  );
}
