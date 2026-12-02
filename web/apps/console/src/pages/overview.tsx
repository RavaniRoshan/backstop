import { BudgetMeters } from "@/components/app/BudgetMeters";
import { EmptyState } from "@/components/app/EmptyState";
import { FirstRun } from "@/components/app/FirstRun";
import { PageHead } from "@/components/app/PageHead";
import { RequestChart } from "@/components/app/RequestChart";
import { StatusPill } from "@/components/app/StatusPill";
import { telemetry, workspace } from "@/lib/telemetry";

export default function OverviewPage() {
  const { kpis, series, budgets, events, providers } =
    telemetry.overview();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Runtime · local process"
        title="Runtime overview"
        lede={
          workspace.simulated
            ? "A read-only view of a wrapped client. The numbers below are a local fixture, not live telemetry."
            : workspace.label === "Live runtime"
              ? `Live read-only telemetry from ${workspace.detail}, polled every two seconds.`
              : "A read-only view of a wrapped client. Use Connect in the header to attach a runtime."
        }
      >
        <span className="app-chip">
          {workspace.simulated ? "Last hour" : "Rolling window"}
        </span>
        {workspace.simulated ? (
          <span className="app-chip app-chip--warn">Fixture data</span>
        ) : null}
      </PageHead>

      {workspace.simulated ? <FirstRun /> : null}

      {kpis.length === 0 ? (
        <EmptyState title="No telemetry yet">
          The runtime has produced no samples, or no endpoint is attached. Use
          Connect in the header to point this console at
          <code>backstop dashboard</code>. The fixture showcase is the default
          local build; the live transport lives in <code>src/data/live.ts</code>.
        </EmptyState>
      ) : null}

      <section className="app-kpis" aria-label="Key metrics">
        {kpis.map((kpi) => (
          <article
            className={`app-kpi${kpi.tone ? ` app-kpi--${kpi.tone}` : ""}`}
            key={kpi.id}
          >
            <p>{kpi.label}</p>
            <strong>{kpi.value}</strong>
            <span>{kpi.detail}</span>
          </article>
        ))}
      </section>

      {kpis.length > 0 ? (
        <>
      <div className="app-grid">
        <section className="app-panel app-panel--chart" aria-labelledby="volume-title">
          <header className="app-panel-head">
            <h2 id="volume-title">Request volume</h2>
            <span>{workspace.simulated ? "last 24 hours" : "rolling samples"}</span>
          </header>
          <RequestChart
            series={series}
            label="Request volume over the last 24 hours"
          />
        </section>

        <section className="app-panel" aria-labelledby="budget-title">
          <header className="app-panel-head">
            <h2 id="budget-title">Budget utilization</h2>
            <span>{budgets.length} clients</span>
          </header>
          <BudgetMeters budgets={budgets} />
          <p className="app-panel-note">
            {workspace.simulated
              ? "Local budgets in this fixture. The optional Redis integration shares budgets across replicas."
              : "Budgets come from the live sessions in the connected process. The optional Redis integration shares them across replicas."}
          </p>
        </section>
      </div>

      <div className="app-grid">
        <section className="app-panel" aria-labelledby="events-title">
          <header className="app-panel-head">
            <h2 id="events-title">Enforcement events</h2>
            <span>Last 5</span>
          </header>
          <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
            <table className="app-table">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Agent</th>
                  <th scope="col">Policy</th>
                  <th scope="col">Outcome</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td className="mono">{event.time}</td>
                    <td>
                      <strong>{event.agent}</strong>
                    </td>
                    <td className="mono">{event.policy}</td>
                    <td>
                      <StatusPill status={event.outcome} />
                    </td>
                    <td className="app-cell-note">{event.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="app-panel" aria-labelledby="providers-title">
          <header className="app-panel-head">
            <h2 id="providers-title">Provider health</h2>
            <span>{providers.length} providers</span>
          </header>
          <ul className="app-health">
            {providers.map((provider) => (
              <li key={provider.id}>
                <i
                  className={`app-health-dot${
                    provider.state === "degraded"
                      ? " app-health-dot--degraded"
                      : ""
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <strong>{provider.name}</strong>
                  <p>{provider.detail}</p>
                </div>
                <span>{provider.latencyMs} ms</span>
              </li>
            ))}
          </ul>
          <p className="app-panel-note">
            State above is recorded from enforcement events. Backstop wraps the SDK client; it does
            not proxy provider traffic.
          </p>
        </section>
      </div>
        </>
      ) : null}
    </div>
  );
}
