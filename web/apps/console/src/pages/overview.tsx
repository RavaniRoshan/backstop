import { BudgetMeters } from "@/components/app/BudgetMeters";
import { PageHead } from "@/components/app/PageHead";
import { RequestChart } from "@/components/app/RequestChart";
import { StatusPill } from "@/components/app/StatusPill";
import { simulatedTelemetry } from "@/lib/telemetry";

export default function OverviewPage() {
  const { kpis, series, budgets, events, providers } =
    simulatedTelemetry.overview();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Runtime · local process"
        title="Runtime overview"
        lede="A read-only view of a wrapped client. Every number on this page comes from a local fixture, not live telemetry."
      >
        <span className="app-chip">Last hour</span>
        <span className="app-chip app-chip--warn">Fixture data</span>
      </PageHead>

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

      <div className="app-grid">
        <section className="app-panel app-panel--chart" aria-labelledby="volume-title">
          <header className="app-panel-head">
            <h2 id="volume-title">Request volume</h2>
            <span>24 hours · simulated</span>
          </header>
          <RequestChart
            series={series}
            label="Simulated request volume over the last 24 hours"
          />
        </section>

        <section className="app-panel" aria-labelledby="budget-title">
          <header className="app-panel-head">
            <h2 id="budget-title">Budget utilization</h2>
            <span>4 clients</span>
          </header>
          <BudgetMeters budgets={budgets} />
          <p className="app-panel-note">
            Local budgets in this fixture. The optional Redis integration shares
            budgets across replicas.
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
            <span>2 providers</span>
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
            Circuit state is simulated. Backstop wraps the SDK client; it does
            not proxy provider traffic.
          </p>
        </section>
      </div>
    </div>
  );
}
