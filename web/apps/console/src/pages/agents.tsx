import type { CSSProperties } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { formatNumber } from "@/lib/format";
import { telemetry } from "@/lib/telemetry";

export default function AgentsPage() {
  const rows = telemetry.agents();
  const tokens = rows.reduce((total, agent) => total + agent.tokens, 0);
  const capped = rows.filter((agent) => agent.status === "capped").length;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Agents"
        lede="Each wrapped client is an independent budget boundary. One agent can hit its ceiling while another keeps working."
      >
        <span className="app-chip">{rows.length} agents</span>
        <span className="app-chip app-chip--warn">{capped} capped</span>
      </PageHead>

      {rows.length === 0 ? (
        <EmptyState title="No agents tracked">
          Agent identities come from live sessions. No runtime is attached, or
          it has not registered a wrapped client yet.
        </EmptyState>
      ) : (
        <>
      <section className="app-kpis" aria-label="Agent totals">
        <article className="app-kpi">
          <p>Agents tracked</p>
          <strong>{rows.length}</strong>
          <span>Separate wrapped clients</span>
        </article>
        <article className="app-kpi">
          <p>Tokens consumed</p>
          <strong>{formatNumber(tokens)}</strong>
          <span>Sum across agents</span>
        </article>
        <article className="app-kpi app-kpi--danger">
          <p>At ceiling</p>
          <strong>{capped}</strong>
          <span>Capped by its own budget</span>
        </article>
      </section>

      <section className="app-panel" aria-labelledby="agents-title">
        <header className="app-panel-head">
          <h2 id="agents-title">Agent budgets</h2>
          <span>Isolated by client</span>
        </header>
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Agent</th>
                <th scope="col">Status</th>
                <th scope="col">Tokens</th>
                <th scope="col">Budget</th>
                <th scope="col">Requests</th>
                <th scope="col">Utilization</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((agent) => {
                const percent =
                  agent.budget && agent.budget > 0
                    ? Math.min(
                        100,
                        Math.round((agent.tokens / agent.budget) * 100),
                      )
                    : null;
                return (
                  <tr key={agent.id}>
                    <td>
                      <strong>{agent.name}</strong>
                    </td>
                    <td>
                      <StatusPill status={agent.status} />
                    </td>
                    <td className="num">{formatNumber(agent.tokens)}</td>
                    <td className="num">{formatNumber(agent.budget)}</td>
                    <td className="num">{formatNumber(agent.requests)}</td>
                    <td>
                      {percent === null ? (
                        <span className="mono">unbounded</span>
                      ) : (
                        <div
                          className={`app-meter app-meter--${
                            percent >= 100
                              ? "exhausted"
                              : percent >= 80
                                ? "warning"
                                : "healthy"
                          }`}
                        >
                          <i style={{ "--pct": `${percent}%` } as CSSProperties} />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          Two clients in one process keep separate budgets and separate circuit
          state. A parent budget can cap every child in a workflow.
        </p>
      </section>
        </>
      )}
    </div>
  );
}
