import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { telemetry, workspace } from "@/lib/telemetry";

export default function AlertsPage() {
  const rules = telemetry.alerts();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Operate"
        title="Alerts"
        lede={
          workspace.simulated
            ? "Rules over budget, circuit and rate conditions. The states shown are a fixture; the repository ships a Prometheus rule set you can adapt."
            : "Detector signals reported by the connected runtime. The repository also ships a Prometheus rule set you can adapt."
        }
      >
        <span className="app-chip">{rules.length} rules</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="rules-title">
        <header className="app-panel-head">
          <h2 id="rules-title">Alert rules</h2>
          <span>Read-only</span>
        </header>
        {rules.length === 0 ? (
          <EmptyState title="No alert rules">
            Rules are evaluated by your monitoring stack against exported
            metrics. The runtime has not reported a detector signal.
          </EmptyState>
        ) : (
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Rule</th>
                <th scope="col">Condition</th>
                <th scope="col">State</th>
                <th scope="col">Context</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.id}>
                  <td>
                    <strong>{rule.name}</strong>
                  </td>
                  <td className="mono">{rule.condition}</td>
                  <td>
                    <StatusPill status={rule.state} />
                  </td>
                  <td className="app-cell-note">{rule.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        <p className="app-panel-note">
          Backstop ships no notification transport. Route alerts through your
          existing monitoring stack.
        </p>
      </section>
    </div>
  );
}
