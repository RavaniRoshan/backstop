import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/app/PageHead";

export const metadata: Metadata = {
  title: "Integrations",
  description:
    "What Backstop wraps, what it exports to, and the boundaries it does not cross — in the same terms the package documents.",
};

const matrix = [
  { target: "OpenAI Python", requires: "openai >=2.37,<4", mode: "Wrapped", note: "HTTP transport replaced in-process." },
  { target: "Anthropic Python", requires: "anthropic >=0.98,<2", mode: "Wrapped", note: "Same policy engine, own breaker." },
  { target: "Prometheus", requires: "backstop-ai[metrics]", mode: "Export", note: "prometheus-client >=0.20." },
  { target: "OpenTelemetry", requires: "backstop-ai[otel]", mode: "Export", note: "Mirror of the same series." },
  { target: "HTTP proxy", requires: "backstop-ai[fastapi]", mode: "Optional", note: "backstop serve, OpenAI-compatible." },
  { target: "Redis", requires: "backstop-ai[redis]", mode: "Optional", note: "Shared budgets across processes." },
  { target: "OpenAI TypeScript", requires: "backstop-ai on npm", mode: "Partial", note: "No ledger, shadow mode or dollar budgets." },
];

const boundaries = [
  "No Datadog exporter. Metrics go to Prometheus or OpenTelemetry; forwarding them onward is yours.",
  "No hosted control plane and no central key store. virtual_keys and secret_provider are indirection over keys you already hold.",
  "Not a multi-provider router. The fallback chain stays inside one provider.",
  "Not LangGraph- or CrewAI-native. No framework-level hooks — the wrap is at the SDK.",
  "No import hooks and no monkey-patching. The transport of a client you construct is replaced.",
];

export default function IntegrationsPage() {
  return (
    <div className="app-page">
      <PageHead
        eyebrow="Operate"
        title="Integrations"
        lede="Everything Backstop attaches to, and the boundaries it keeps. The console reads this matrix from the same facts the marketing site and the docs publish."
      >
        <span className="app-chip">{matrix.length} targets</span>
        <span className="app-chip">Read-only</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="matrix-title">
        <header className="app-panel-head">
          <h2 id="matrix-title">Support matrix</h2>
          <span>Pinned ranges, not future majors</span>
        </header>
        <div className="app-table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Target</th>
                <th scope="col">Requires</th>
                <th scope="col">Mode</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {matrix.map((row) => (
                <tr key={row.target}>
                  <td>
                    <strong>{row.target}</strong>
                  </td>
                  <td className="mono">{row.requires}</td>
                  <td>{row.mode}</td>
                  <td>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="app-panel" aria-labelledby="bounds-title">
        <header className="app-panel-head">
          <h2 id="bounds-title">What it is not</h2>
          <span>Stated so a graph cannot invent the rest</span>
        </header>
        <ul className="app-bounds">
          {boundaries.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <p className="app-note">
        Integration status is factual and does not depend on this console
        connecting to anything. See{" "}
        <Link href="/docs/integrations/">the integrations docs</Link> and{" "}
        <Link href="/integrations/">the marketing matrix</Link> for the same
        table with install commands.
      </p>
    </div>
  );
}
