import { EmptyState } from "@/components/app/EmptyState";
import { LiveTrace } from "@/components/app/LiveTrace";
import { PageHead } from "@/components/app/PageHead";
import { telemetry, workspace } from "@/lib/telemetry";

export default function LiveTracesPage() {
  const rows = telemetry.requests();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Live traces"
        lede="A deterministic replay of the fixture's request tail. Playback timing is identical on every run, and no provider is contacted."
      >
        <span className="app-chip">{workspace.simulated ? "Replay" : "Not connected"}</span>
      </PageHead>

      {rows.length === 0 ? (
        <EmptyState title="No decisions to replay">
          A trace replay needs a recorded request tail. Connect an adapter to
          stream decisions, or use the demo build to watch a deterministic run.
        </EmptyState>
      ) : (
        <LiveTrace rows={rows} />
      )}

      <section className="app-panel">
        <header className="app-panel-head">
          <h2>What you are watching</h2>
          <span>In-process decisions</span>
        </header>
        <dl className="app-detail">
          <div>
            <dt>Allowed</dt>
            <dd>The request passed the budget and circuit check and was dispatched.</dd>
          </div>
          <div>
            <dt>Blocked</dt>
            <dd>The request overran its policy and raised a budget error before dispatch.</dd>
          </div>
          <div>
            <dt>Circuit open</dt>
            <dd>The provider was failing, so the guardrail failed fast in-process.</dd>
          </div>
          <div>
            <dt>Latency</dt>
            <dd>Guardrail time plus the provider call. Real provider latency dominates.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
