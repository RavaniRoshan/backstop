import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { telemetry, workspace } from "@/lib/telemetry";

export default function AuditLogPage() {
  const rows = telemetry.auditLog();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Audit log"
        lede="Read-only record of policy and configuration changes in this workspace. This build exposes no write path."
      >
        <span className="app-chip">{rows.length} entries</span>
        {workspace.simulated ? (
          <span className="app-chip app-chip--warn">Fixture data</span>
        ) : null}
      </PageHead>

      <section className="app-panel" aria-labelledby="audit-title">
        <header className="app-panel-head">
          <h2 id="audit-title">Recent changes</h2>
          <span>Newest first</span>
        </header>
        {rows.length === 0 ? (
          <EmptyState title="No changes recorded">
            No policy or configuration change has been reported to this console.
            The audit log is read-only by design.
          </EmptyState>
        ) : (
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
        )}
        <p className="app-panel-note">
          Backstop itself does not ship long-term audit storage. Export the
          event tail to your own stack if you need retention.
        </p>
      </section>
    </div>
  );
}
