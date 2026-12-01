import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { simulatedTelemetry } from "@/lib/telemetry";

export const metadata: Metadata = {
  title: "Circuit breakers",
  description:
    "Simulated circuit breaker states for wrapped providers: closed, open and half-open transitions with failure counters.",
};

export default function CircuitBreakersPage() {
  const breakers = simulatedTelemetry.circuitBreakers();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Circuit breakers"
        lede="Each wrapped provider gets its own breaker. After repeated failures the breaker opens and calls fail fast in-process instead of reaching the network."
      >
        <span className="app-chip">{breakers.length} breakers</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-breakers" aria-label="Breaker states">
        {breakers.map((breaker) => (
          <article className="app-breaker" key={breaker.id}>
            <header className="app-breaker-head">
              <h2>{breaker.name}</h2>
              <StatusPill status={breaker.state} />
            </header>
            <div className="app-breaker-stats">
              <div>
                <span>Failures</span>
                <strong>{breaker.failures}</strong>
              </div>
              <div>
                <span>Threshold</span>
                <strong>{breaker.threshold}</strong>
              </div>
              <div>
                <span>Updated</span>
                <strong>{breaker.updated}</strong>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="app-panel" aria-labelledby="state-model-title">
        <header className="app-panel-head">
          <h2 id="state-model-title">State model</h2>
          <span>Closed → open → half-open</span>
        </header>
        <ol className="app-flow">
          <li>
            <span>01</span>
            <div>
              <strong>Closed</strong>
              <p>
                Requests pass through. Consecutive provider failures increment
                the counter until it reaches the threshold.
              </p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>Open</strong>
              <p>
                The breaker rejects calls immediately with a circuit-open
                outcome. No provider request is sent and no tokens are spent.
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>Half-open</strong>
              <p>
                After the cooldown a limited probe is allowed. A success closes
                the breaker; another failure reopens it.
              </p>
            </div>
          </li>
        </ol>
        <p className="app-panel-note">
          Thresholds and cooldowns are per client configuration. This page shows
          fixture values for the wrapped OpenAI and Anthropic clients.
        </p>
      </section>

      <p className="app-note">
        <strong>Simulated data.</strong> Breaker state lives in the local
        process unless a shared backend is configured. This build is read-only,
        so breakers cannot be tripped or reset from the console.
      </p>
    </div>
  );
}
