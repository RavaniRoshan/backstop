import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { simulatedTelemetry } from "@/lib/telemetry";

export default function ProvidersPage() {
  const providers = simulatedTelemetry.providers();
  const breakers = simulatedTelemetry.circuitBreakers();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Providers"
        lede="The provider clients Backstop can wrap. Health is observed on the transport, not fetched from a provider status page."
      >
        <span className="app-chip">{providers.length} providers</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <div className="app-grid">
        {providers.map((provider) => (
          <section className="app-panel" key={provider.id} aria-labelledby={`${provider.id}-title`}>
            <header className="app-panel-head">
              <h2 id={`${provider.id}-title`}>{provider.name}</h2>
              <StatusPill status={provider.state} />
            </header>
            <dl className="app-detail">
              <div>
                <dt>Observed latency</dt>
                <dd className="num">{provider.latencyMs} ms</dd>
              </div>
              <div>
                <dt>Detail</dt>
                <dd>{provider.detail}</dd>
              </div>
            </dl>
          </section>
        ))}
      </div>

      <section className="app-panel" aria-labelledby="provider-matrix-title">
        <header className="app-panel-head">
          <h2 id="provider-matrix-title">Circuit state by provider</h2>
          <span>From the transport</span>
        </header>
        <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Provider</th>
                <th scope="col">Circuit</th>
                <th scope="col">Failures</th>
                <th scope="col">Threshold</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {breakers.map((breaker) => (
                <tr key={breaker.id}>
                  <td>
                    <strong>{breaker.name}</strong>
                  </td>
                  <td>
                    <StatusPill status={breaker.state} />
                  </td>
                  <td className="num">{breaker.failures}</td>
                  <td className="num">{breaker.threshold}</td>
                  <td className="mono">{breaker.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          Backstop does not proxy provider traffic. Credentials stay with the
          client you construct.
        </p>
      </section>
    </div>
  );
}
