import { PageHead } from "@/components/app/PageHead";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { simulatedTelemetry } from "@/lib/telemetry";

export default function SettingsPage() {
  const rows = simulatedTelemetry.settings();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Configure"
        title="Settings"
        lede="Workspace configuration for this console. The values are read-only: this build exposes no write path to a runtime."
      >
        <span className="app-chip">Read-only</span>
        <span className="app-chip app-chip--warn">No persistence</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="appearance-title">
        <header className="app-panel-head">
          <h2 id="appearance-title">Appearance</h2>
          <span>Follows your device by default</span>
        </header>
        <div className="app-setting-row">
          <div>
            <strong>Theme</strong>
            <p>System mode follows the device preference and updates live.</p>
          </div>
          <ThemeToggle />
        </div>
      </section>

      <section className="app-panel" aria-labelledby="settings-title">
        <header className="app-panel-head">
          <h2 id="settings-title">Workspace</h2>
          <span>Fixture values</span>
        </header>
        <dl className="app-detail">
          {rows.map((row) => (
            <div key={row.label} className="app-detail-wide">
              <dt>{row.label}</dt>
              <dd>
                {row.value}
                <span className="app-cell-note"> — {row.note}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="app-panel-note">
          Changing a budget, policy or exporter is a runtime configuration
          change. Backstop does not persist settings in this build.
        </p>
      </section>
    </div>
  );
}
