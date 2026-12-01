import type { CSSProperties } from "react";
import type { Budget } from "@/lib/telemetry";
import { formatNumber } from "@/lib/format";

export function BudgetMeters({ budgets }: { budgets: Budget[] }) {
  return (
    <ul className="app-budget-list">
      {budgets.map((budget) => {
        const percent = Math.round(
          (budget.usedTokens / budget.limitTokens) * 100,
        );

        return (
          <li key={budget.id}>
            <div className="app-budget-top">
              <strong>{budget.label}</strong>
              <span>{percent}%</span>
            </div>
            <div className={`app-meter app-meter--${budget.status}`}>
              <i style={{ "--pct": `${percent}%` } as CSSProperties} />
            </div>
            <p className="app-budget-meta">
              {formatNumber(budget.usedTokens)} /{" "}
              {formatNumber(budget.limitTokens)} tokens · {budget.scope}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
