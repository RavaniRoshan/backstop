import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { telemetry } from "@/lib/telemetry";

export default function ProvidersPage() {
  const providers = telemetry.providers();
  const breakers = telemetry.circuitBreakers();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Providers"
        lede="The provider clients Backstop can wrap. Health is observed on the transport, not fetched from a provider status page."
      >
        <span className="app-chip">{providers.length} providers</span>
      </PageHead>

      {providers.length === 0 ? (
        <EmptyState title="No providers observed">
          Health is observed on the transport of a wrapped client. No runtime
          is attached, or it has not made a provider call yet.
        </EmptyState>
      ) : (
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
      )}

      <section className="app-panel" aria-labelledby="provider-matrix-title">
        <header className="app-panel-head">
          <h2 id="provider-matrix-title">Circuit state by provider</h2>
          <span>From the transport</span>
        </header>
        {breakers.length === 0 ? (
          <EmptyState title="No circuit state reported">
            Breaker state arrives with the same transport observation as
            provider health.
          </EmptyState>
        ) : (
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
                  <td className="num">
                    {breaker.failures === null ? "—" : breaker.failures}
                  </td>
                  <td className="num">
                    {breaker.threshold === null ? "—" : breaker.threshold}
                  </td>
                  <td className="mono">{breaker.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        <p className="app-panel-note">
          Backstop does not proxy provider traffic. Credentials stay with the
          client you construct.
        </p>
      </section>
    </div>
  );
}
