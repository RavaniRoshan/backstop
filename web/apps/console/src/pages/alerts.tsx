import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";

const rules = [
  {
    id: "budget-exhausted",
    name: "Budget exhausted",
    condition: "remaining_tokens == 0",
    state: "firing",
    detail: "batch-indexer at its session ceiling",
  },
  {
    id: "blocked-rate",
    name: "Blocked rate high",
    condition: "blocked / total > 5% over 15m",
    state: "pending",
    detail: "Observed 1.2% in the fixture window",
  },
  {
    id: "circuit-open",
    name: "Circuit open",
    condition: "breaker_state == open for 5m",
    state: "inactive",
    detail: "No provider is currently tripped",
  },
  {
    id: "retry-storm",
    name: "Retry amplification",
    condition: "retries / requests > 1.8",
    state: "inactive",
    detail: "Backoff stays inside the transport",
  },
];

export default function AlertsPage() {
  return (
    <div className="app-page">
      <PageHead
        eyebrow="Operate"
        title="Alerts"
        lede="Rules over budget, circuit and rate conditions. The states shown are a fixture; the repository ships a Prometheus rule set you can adapt."
      >
        <span className="app-chip">4 rules</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="rules-title">
        <header className="app-panel-head">
          <h2 id="rules-title">Alert rules</h2>
          <span>Read-only</span>
        </header>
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
        <p className="app-panel-note">
          Backstop ships no notification transport. Route alerts through your
          existing monitoring stack.
        </p>
      </section>
    </div>
  );
}
