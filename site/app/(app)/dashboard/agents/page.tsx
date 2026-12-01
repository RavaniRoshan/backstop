import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { simulatedTelemetry } from "@/lib/telemetry";
import { formatNumber, percentOf } from "@/lib/format";

export const metadata: Metadata = {
  title: "Agents",
  description:
    "Simulated agent list: session status, token consumption, budget utilization and request counts.",
};

export default function AgentsPage() {
  const agents = simulatedTelemetry.agents();
  const running = agents.filter((agent) => agent.status === "running").length;
  const capped = agents.filter((agent) => agent.status === "capped").length;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Agents"
        lede="Each wrapped client is an independent boundary. One agent can hit its ceiling while the others keep working."
      >
        <span className="app-chip app-chip--accent">{running} running</span>
        <span className="app-chip">{capped} capped</span>
      </PageHead>

      <div className="app-grid app-grid--even">
        {agents.map((agent) => {
          const percent = Math.round((agent.tokens / agent.budget) * 100);
          const status =
            agent.status === "capped"
              ? "exhausted"
              : percent >= 80
                ? "warning"
                : "healthy";

          return (
            <section className="app-panel" key={agent.id}>
              <header className="app-panel-head">
                <h2>{agent.name}</h2>
                <StatusPill status={agent.status} />
              </header>
              <div className="app-agent-body">
                <div className="app-budget-top">
                  <strong>Budget utilization</strong>
                  <span>{percent}%</span>
                </div>
                <div className={`app-meter app-meter--${status}`}>
                  <i style={{ width: `${percent}%` }} />
                </div>
                <div className="app-agent-meta">
                  <div>
                    <span>Tokens</span>
                    <strong>{formatNumber(agent.tokens)}</strong>
                  </div>
                  <div>
                    <span>Ceiling</span>
                    <strong>{formatNumber(agent.budget)}</strong>
                  </div>
                  <div>
                    <span>Requests</span>
                    <strong>{formatNumber(agent.requests)}</strong>
                  </div>
                </div>
              </div>
              <p className="app-panel-note">
                {agent.status === "capped"
                  ? "Session stopped at its own ceiling; sibling agents unaffected."
                  : `${percentOf(agent.tokens, agent.budget)} of the session budget consumed.`}
              </p>
            </section>
          );
        })}
      </div>

      <section className="app-panel" aria-labelledby="agents-table-title">
        <header className="app-panel-head">
          <h2 id="agents-table-title">Sessions</h2>
          <span>Simulated workspace</span>
        </header>
        <div className="app-table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Agent</th>
                <th scope="col">Status</th>
                <th scope="col">Tokens</th>
                <th scope="col">Budget</th>
                <th scope="col">Utilization</th>
                <th scope="col">Requests</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent.id}>
                  <td>
                    <strong>{agent.name}</strong>
                  </td>
                  <td>
                    <StatusPill status={agent.status} />
                  </td>
                  <td className="num">{formatNumber(agent.tokens)}</td>
                  <td className="num">{formatNumber(agent.budget)}</td>
                  <td className="num">
                    {percentOf(agent.tokens, agent.budget)}
                  </td>
                  <td className="num">{formatNumber(agent.requests)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          Budgets are local to the process by default. Hierarchical budgets can
          cap a family of agents under one parent ceiling.
        </p>
      </section>

      <p className="app-note">
        <strong>Simulated data.</strong> No agent runtime is connected to this
        page. It illustrates the state a wrapped process would expose.
      </p>
    </div>
  );
}
