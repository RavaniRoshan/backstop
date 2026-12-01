import { PageHead } from "@/components/app/PageHead";
import { simulatedTelemetry } from "@/lib/telemetry";

const priorities = [
  {
    id: "critical",
    label: "Critical",
    body: "Jumps the queue when slots free up. Starvation handling keeps lower priorities from being ignored forever.",
  },
  {
    id: "default",
    label: "Default",
    body: "Standard admission. Competes for the concurrency slots inside the configured limit.",
  },
  {
    id: "background",
    label: "Background",
    body: "Admitted when capacity allows. The first traffic to be held when the limit is reached.",
  },
];

export default function ConcurrencyPage() {
  const { kpis } = simulatedTelemetry.overview();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Concurrency"
        lede="Admission runs inside the process. A concurrency limit bounds in-flight requests, and priority decides which queued call goes next."
      >
        <span className="app-chip">AIMD</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-kpis" aria-label="Concurrency metrics">
        {kpis.slice(0, 3).map((kpi) => (
          <article className="app-kpi" key={kpi.id}>
            <p>{kpi.label}</p>
            <strong>{kpi.value}</strong>
            <span>{kpi.detail}</span>
          </article>
        ))}
        <article className="app-kpi">
          <p>Queue timeout</p>
          <strong>10.0 s</strong>
          <span>Default before a request is rejected</span>
        </article>
      </section>

      <section className="app-panel" aria-labelledby="queue-title">
        <header className="app-panel-head">
          <h2 id="queue-title">Admission order</h2>
          <span>Priority classes</span>
        </header>
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Priority</th>
                <th scope="col">Behavior</th>
              </tr>
            </thead>
            <tbody>
              {priorities.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.label}</strong>
                  </td>
                  <td className="app-cell-note">{row.body}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          Adaptive concurrency raises and lowers the slot count as provider
          latency moves, while the configured limit remains a hard ceiling.
        </p>
      </section>
    </div>
  );
}
