import { BudgetMeters } from "@/components/app/BudgetMeters";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { formatNumber } from "@/lib/format";
import { telemetry } from "@/lib/telemetry";

export default function BudgetsPage() {
  const budgets = telemetry.budgets();
  const used = budgets.reduce((total, budget) => total + budget.usedTokens, 0);
  const limit = budgets.reduce((total, budget) => total + budget.limitTokens, 0);

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Budgets"
        lede="Token ceilings per wrapped client, with utilization and exhaustion state. Local to the process unless shared through the optional Redis tier."
      >
        <span className="app-chip">{budgets.length} clients</span>
      </PageHead>

      {budgets.length === 0 ? (
        <EmptyState title="No budgets reported">
          Budgets are read from a connected runtime. No runtime is attached, or
          it has not registered a session yet. Configuration lives in the
          runtime, not here.
        </EmptyState>
      ) : (
        <>
      <section className="app-kpis" aria-label="Budget totals">
        <article className="app-kpi">
          <p>Tokens used</p>
          <strong>{formatNumber(used)}</strong>
          <span>Across all wrapped clients</span>
        </article>
        <article className="app-kpi">
          <p>Tokens allocated</p>
          <strong>{formatNumber(limit)}</strong>
          <span>Sum of session ceilings</span>
        </article>
        <article className="app-kpi app-kpi--danger">
          <p>Exhausted</p>
          <strong>{budgets.filter((budget) => budget.status === "exhausted").length}</strong>
          <span>Client at its ceiling</span>
        </article>
      </section>

      <div className="app-grid">
        <section className="app-panel" aria-labelledby="budget-meters-title">
          <header className="app-panel-head">
            <h2 id="budget-meters-title">Utilization</h2>
            <span>Percentage of ceiling</span>
          </header>
          <BudgetMeters budgets={budgets} />
        </section>

        <section className="app-panel" aria-labelledby="budget-table-title">
          <header className="app-panel-head">
            <h2 id="budget-table-title">Allocation</h2>
            <span>Read-only</span>
          </header>
          <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
            <table className="app-table">
              <thead>
                <tr>
                  <th scope="col">Client</th>
                  <th scope="col">Scope</th>
                  <th scope="col">Status</th>
                  <th scope="col">Remaining</th>
                </tr>
              </thead>
              <tbody>
                {budgets.map((budget) => (
                  <tr key={budget.id}>
                    <td>
                      <strong>{budget.label}</strong>
                    </td>
                    <td>{budget.scope}</td>
                    <td>
                      <StatusPill status={budget.status} />
                    </td>
                    <td className="num">
                      {formatNumber(budget.limitTokens - budget.usedTokens)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <p className="app-panel-note">
        Raising a budget is a runtime configuration change and is not exposed in
        this read-only build.
      </p>
        </>
      )}
    </div>
  );
}
