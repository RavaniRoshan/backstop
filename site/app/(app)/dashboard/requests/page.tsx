import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { RequestsExplorer } from "@/components/app/RequestsExplorer";
import { simulatedTelemetry } from "@/lib/telemetry";

export const metadata: Metadata = {
  title: "Requests",
  description:
    "Simulated request explorer: decisions, policies, token counts and latency for wrapped OpenAI and Anthropic clients.",
};

export default function RequestsPage() {
  const rows = simulatedTelemetry.requests();
  const allowed = rows.filter((row) => row.outcome === "allowed").length;
  const blocked = rows.filter((row) => row.outcome === "blocked").length;
  const circuit = rows.filter((row) => row.outcome === "circuit_open").length;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Requests"
        lede="One row per decision from the wrapped clients. The fixture never contacts a provider."
      >
        <span className="app-chip">{rows.length} records</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-kpis" aria-label="Outcome counts">
        <article className="app-kpi">
          <p>Allowed</p>
          <strong>{allowed}</strong>
          <span>Admitted before dispatch</span>
        </article>
        <article className="app-kpi app-kpi--warning">
          <p>Blocked</p>
          <strong>{blocked}</strong>
          <span>Budget or policy rejection</span>
        </article>
        <article className="app-kpi">
          <p>Circuit open</p>
          <strong>{circuit}</strong>
          <span>Failed fast in-process</span>
        </article>
        <article className="app-kpi">
          <p>Window</p>
          <strong>1 h</strong>
          <span>Local ring buffer</span>
        </article>
      </section>

      <RequestsExplorer rows={rows} />
    </div>
  );
}
