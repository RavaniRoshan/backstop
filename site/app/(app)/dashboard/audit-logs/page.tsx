import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { simulatedTelemetry } from "@/lib/telemetry";

export const metadata: Metadata = {
  title: "Audit log",
  description:
    "Simulated configuration audit trail: actor, action and target for control-plane changes.",
};

export default function AuditLogsPage() {
  const rows = simulatedTelemetry.auditLog();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Audit log"
        lede="Control-plane changes recorded with actor, action and target. Runtime enforcement decisions live in Requests instead."
      >
        <span className="app-chip">{rows.length} entries</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="audit-title">
        <header className="app-panel-head">
          <h2 id="audit-title">Recent changes</h2>
          <span>Newest first · simulated</span>
        </header>
        <div className="app-table-wrap">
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
                  <td className="app-cell-note">{row.action}</td>
                  <td className="mono">{row.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          File-based policy edits made outside the console are not captured
          here.
        </p>
      </section>

      <p className="app-note">
        <strong>Simulated data.</strong> The audit trail is a fixture. Durable
        audit storage and tamper-evident export are deployment concerns, not
        features of the runtime.
      </p>
    </div>
  );
}
