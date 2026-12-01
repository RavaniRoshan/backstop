import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { BudgetMeters } from "@/components/app/BudgetMeters";
import { simulatedTelemetry } from "@/lib/telemetry";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Budgets",
  description:
    "Simulated budget view: token ceilings, utilization and exhaustion for four wrapped clients.",
};

export default function BudgetsPage() {
  const budgets = simulatedTelemetry.budgets();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Budgets"
        lede="Token ceilings per wrapped client. A request that does not fit the remaining capacity is rejected before dispatch."
      >
        <span className="app-chip">{budgets.length} budgets</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <div className="app-grid app-grid--even">
        {budgets.map((budget) => {
          const percent = Math.round(
            (budget.usedTokens / budget.limitTokens) * 100,
          );
          const remaining = budget.limitTokens - budget.usedTokens;

          return (
            <section className="app-panel" key={budget.id}>
              <header className="app-panel-head">
                <h2>{budget.label}</h2>
                <StatusPill status={budget.status} />
              </header>
              <div className="app-panel-body">
                <span className="app-figure">{percent}%</span>
                <div className={`app-meter app-meter--${budget.status}`}>
                  <i style={{ width: `${percent}%` }} />
                </div>
                <div className="app-agent-meta">
                  <div>
                    <span>Used</span>
                    <strong>{formatNumber(budget.usedTokens)}</strong>
                  </div>
                  <div>
                    <span>Remaining</span>
                    <strong>{formatNumber(remaining)}</strong>
                  </div>
                  <div>
                    <span>Ceiling</span>
                    <strong>{formatNumber(budget.limitTokens)}</strong>
                  </div>
                </div>
              </div>
              <p className="app-panel-note">{budget.scope} · local state</p>
            </section>
          );
        })}
      </div>

      <section className="app-panel" aria-labelledby="budget-list-title">
        <header className="app-panel-head">
          <h2 id="budget-list-title">Allocations</h2>
          <span>Sorted by utilization</span>
        </header>
        <BudgetMeters
          budgets={[...budgets].sort(
            (a, b) => b.usedTokens / b.limitTokens - a.usedTokens / a.limitTokens,
          )}
        />
      </section>

      <p className="app-note">
        <strong>Simulated data.</strong> Budgets stay local to the process by
        default. The optional Redis integration shares them across replicas.
        This build exposes no write path, so allocations cannot be edited here.
      </p>
    </div>
  );
}
