import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { simulatedTelemetry } from "@/lib/telemetry";

export const metadata: Metadata = {
  title: "Providers",
  description:
    "Simulated provider health for the wrapped OpenAI and Anthropic clients, including observed latency and breaker state.",
};

export default function ProvidersPage() {
  const providers = simulatedTelemetry.providers();
  const breakers = simulatedTelemetry.circuitBreakers();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Providers"
        lede="Backstop wraps the SDK client on the call path. It sees the request before dispatch and records the decision; provider traffic is never proxied."
      >
        <span className="app-chip">{providers.length} wrapped</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="health-title">
        <header className="app-panel-head">
          <h2 id="health-title">Provider health</h2>
          <span>Observed from the call path</span>
        </header>
        <ul className="app-health">
          {providers.map((provider) => (
            <li key={provider.id}>
              <i
                className={`app-health-dot${
                  provider.state === "degraded"
                    ? " app-health-dot--degraded"
                    : provider.state === "paused"
                      ? " app-health-dot--paused"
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
      </section>

      <section className="app-panel" aria-labelledby="breaker-map-title">
        <header className="app-panel-head">
          <h2 id="breaker-map-title">Breaker per provider</h2>
          <span>Fail fast when a provider degrades</span>
        </header>
        <div className="app-table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Provider</th>
                <th scope="col">State</th>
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
                  <td className="mono">{breaker.failures}</td>
                  <td className="mono">{breaker.threshold}</td>
                  <td className="mono">{breaker.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="app-panel" aria-labelledby="boundary-title">
        <header className="app-panel-head">
          <h2 id="boundary-title">Integration boundary</h2>
          <span>In-process guard, not a gateway</span>
        </header>
        <ol className="app-flow">
          <li>
            <span>01</span>
            <div>
              <strong>Your code calls the wrapped client</strong>
              <p>
                The Backstop wrapper receives the prompt or tool call before the
                SDK builds a network request.
              </p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>Backstop decides</strong>
              <p>
                Budget, concurrency, policy and breaker checks run in-process.
                A rejection returns without touching the network.
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>The provider sees only admitted calls</strong>
              <p>
                Credentials and traffic stay between your process and the
                provider. Backstop never becomes a proxy in the data path.
              </p>
            </div>
          </li>
        </ol>
        <p className="app-panel-note">
          Only OpenAI and Anthropic clients are wrapped in this build. Other
          providers need an equivalent adapter before they appear here.
        </p>
      </section>

      <p className="app-note">
        <strong>Simulated data.</strong> Latency and breaker values are fixture
        data for demonstration. No provider was contacted to render this page.
      </p>
    </div>
  );
}
