import { PageHead } from "@/components/app/PageHead";
import { simulatedTelemetry } from "@/lib/telemetry";

export default function AuditLogPage() {
  const rows = simulatedTelemetry.auditLog();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Audit log"
        lede="Read-only record of policy and configuration changes in the simulated workspace. This build exposes no write path."
      >
        <span className="app-chip">{rows.length} entries</span>
        <span className="app-chip app-chip--warn">Fixture data</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="audit-title">
        <header className="app-panel-head">
          <h2 id="audit-title">Recent changes</h2>
          <span>Newest first</span>
        </header>
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Actor</th>
                <th scope="col">Action</th>
                <th scope="col">Target</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="mono">{row.time}</td>
                  <td>
                    <strong>{row.actor}</strong>
                  </td>
                  <td>{row.action}</td>
                  <td className="mono">{row.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          Backstop itself does not ship long-term audit storage. Export the
          event tail to your own stack if you need retention.
        </p>
      </section>
    </div>
  );
}
