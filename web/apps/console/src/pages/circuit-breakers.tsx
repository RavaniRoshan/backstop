import type { CSSProperties } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { telemetry } from "@/lib/telemetry";

const states = [
  {
    id: "closed",
    title: "Closed",
    body: "Requests pass through. Consecutive provider failures are counted against the threshold.",
  },
  {
    id: "open",
    title: "Open",
    body: "The guardrail fails fast in-process. No request reaches the provider until the reset window expires.",
  },
  {
    id: "half-open",
    title: "Half-open",
    body: "A single probe is allowed. Success closes the circuit; another failure reopens it.",
  },
];

export default function CircuitBreakersPage() {
  const breakers = telemetry.circuitBreakers();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Circuit breakers"
        lede="Provider health as seen by the transport. A breaker trips on repeated failures and probes to recover; the state lives with the wrapped client."
      >
        <span className="app-chip">{breakers.length} circuits</span>
      </PageHead>

      {breakers.length === 0 ? (
        <EmptyState title="No breakers reported">
          Breaker state lives with the wrapped client. No runtime is attached,
          or it has not registered a session yet.
        </EmptyState>
      ) : (
      <div className="app-grid">
        {breakers.map((breaker) => (
          <section className="app-panel" key={breaker.id} aria-labelledby={breaker.id}>
            <header className="app-panel-head">
              <h2 id={breaker.id}>{breaker.name}</h2>
              <StatusPill status={breaker.state} />
            </header>
            <dl className="app-detail">
              <div>
                <dt>Failures</dt>
                <dd className="num">
                  {breaker.failures === null || breaker.threshold === null
                    ? "not reported"
                    : `${breaker.failures} / ${breaker.threshold}`}
                </dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd className="mono">{breaker.updated}</dd>
              </div>
            </dl>
            {breaker.failures !== null && breaker.threshold ? (
              <div className="app-meter app-meter--warning">
                <i
                  style={{
                    "--pct": `${Math.min(
                      100,
                      Math.round((breaker.failures / breaker.threshold) * 100),
                    )}%`,
                  } as CSSProperties}
                />
              </div>
            ) : null}
            <p className="app-panel-note">
              Failure count against the trip threshold for this provider.
            </p>
          </section>
        ))}
      </div>
      )}

      <section className="app-panel" aria-labelledby="states-title">
        <header className="app-panel-head">
          <h2 id="states-title">State machine</h2>
          <span>Three states</span>
        </header>
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">State</th>
                <th scope="col">Behavior</th>
              </tr>
            </thead>
            <tbody>
              {states.map((state) => (
                <tr key={state.id}>
                  <td>
                    <StatusPill status={state.id} />
                  </td>
                  <td className="app-cell-note">{state.body}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
