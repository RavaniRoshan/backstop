import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { simulatedTelemetry } from "@/lib/telemetry";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Simulated console settings and runtime defaults: enforcement mode, budget scope, telemetry retention and provider wrapping.",
};

export default function SettingsPage() {
  const rows = simulatedTelemetry.settings();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Configure"
        title="Settings"
        lede="Defaults as observed by the console. Configuration is owned by the runtime and its environment, so this page is read-only."
      >
        <span className="app-chip">Read-only</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="settings-title">
        <header className="app-panel-head">
          <h2 id="settings-title">Runtime defaults</h2>
          <span>Resolved at process start</span>
        </header>
        <dl className="app-settings">
          {rows.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>
                <strong>{row.value}</strong>
                <span>{row.note}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="app-panel" aria-labelledby="write-path-title">
        <header className="app-panel-head">
          <h2 id="write-path-title">Why nothing is editable</h2>
          <span>Correctness over convenience</span>
        </header>
        <ol className="app-flow">
          <li>
            <span>01</span>
            <div>
              <strong>The runtime is the source of truth</strong>
              <p>
                Budgets, policies and breakers are declared in code and
                environment variables, not mutated over HTTP.
              </p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>A read-only console cannot drift</strong>
              <p>
                Showing values that no write path can change keeps the display
                honest about what the process is actually enforcing.
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>Changes flow through deployment</strong>
              <p>
                Edit configuration, redeploy, and the console reflects the new
                process the next time it starts.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <p className="app-note">
        <strong>Simulated data.</strong> These values preview the console
        layout. Wire a telemetry adapter to your deployment to display real
        defaults.
      </p>
    </div>
  );
}
