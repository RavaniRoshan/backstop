import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { telemetry } from "@/lib/telemetry";

export default function PoliciesPage() {
  const rows = telemetry.policies();
  const shadow = rows.filter((row) => row.mode === "shadow").length;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Policies"
        lede="Budget, concurrency, circuit and shadow policies attached to the runtime. A policy is a set of checks, not a proxy tier."
      >
        <span className="app-chip">{rows.length} policies</span>
        <span className="app-chip app-chip--warn">{shadow} in shadow</span>
      </PageHead>

      {rows.length === 0 ? (
        <EmptyState title="No policies attached">
          Policies are declared on the runtime. The snapshot endpoint does not
          export configuration, so this view stays empty until that contract
          grows.
        </EmptyState>
      ) : (
        <>
      <section className="app-panel" aria-labelledby="policies-title">
        <header className="app-panel-head">
          <h2 id="policies-title">Attached policies</h2>
          <span>Enforce or shadow</span>
        </header>
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Policy</th>
                <th scope="col">Mode</th>
                <th scope="col">Ceiling</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.name}</strong>
                    <div className="mono app-cell-note">{row.id}</div>
                  </td>
                  <td>
                    <StatusPill status={row.mode} />
                  </td>
                  <td className="mono">{row.budget}</td>
                  <td className="app-cell-note">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="app-panel">
        <header className="app-panel-head">
          <h2>Shadow mode</h2>
          <span>Observe before enforcing</span>
        </header>
        <p className="app-panel-note">
          A shadow policy records what would have been blocked while the
          workload keeps running. Use it to evaluate a new ceiling before it can
          break production.
        </p>
      </section>
        </>
      )}
    </div>
  );
}
