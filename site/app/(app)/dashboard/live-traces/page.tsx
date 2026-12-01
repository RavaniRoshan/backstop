import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { LiveTrace } from "@/components/app/LiveTrace";
import { simulatedTelemetry } from "@/lib/telemetry";

export const metadata: Metadata = {
  title: "Live traces",
  description:
    "Deterministic replay of Backstop request decisions: admit, budget block and circuit-open outcomes as they arrive.",
};

export default function LiveTracesPage() {
  const rows = simulatedTelemetry.requests();
  const blocked = rows.filter((row) => row.outcome !== "allowed").length;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Live traces"
        lede="The tail of the decision stream. Each row is one request that reached the policy engine, in arrival order, with the outcome it was given."
      >
        <span className="app-chip">{rows.length} rows</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-kpis" aria-label="Trace shape">
        <article className="app-kpi">
          <p>Rows replayed</p>
          <strong>{rows.length}</strong>
          <span>Fixture tail, fixed order</span>
        </article>
        <article className="app-kpi app-kpi--warning">
          <p>Non-admitted</p>
          <strong>{blocked}</strong>
          <span>Blocked or circuit-open</span>
        </article>
        <article className="app-kpi">
          <p>Step interval</p>
          <strong>900 ms</strong>
          <span>Compressed for review</span>
        </article>
        <article className="app-kpi">
          <p>Stream</p>
          <strong>Local</strong>
          <span>Nothing leaves the process</span>
        </article>
      </section>

      <LiveTrace rows={rows} />

      <p className="app-note">
        <strong>This is a replay, not a subscription.</strong> The console has no
        backend to attach to, so the sequence, the token counts and the decisions
        are a fixed fixture replayed on a timer. A live deployment reads the same
        fields from the process&rsquo;s own ring buffer and bounded audit tail.
      </p>
    </div>
  );
}
