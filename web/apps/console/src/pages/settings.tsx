import { useState } from "react";
import { Switch } from "@base-ui-components/react/switch";
import { PageHead } from "@/components/app/PageHead";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { telemetry, workspace } from "@/lib/telemetry";
import {
  readDensity,
  readReducedMotion,
  setDensity,
  setReducedMotion,
  type Density,
} from "@/lib/preferences";

export default function SettingsPage() {
  const rows = telemetry.settings();
  const [density, setDensityState] = useState<Density>(() => readDensity());
  const [reduced, setReducedState] = useState<boolean>(() => readReducedMotion());

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Configure"
        title="Settings"
        lede="Workspace configuration for this console. The values are read-only: the console has no write path to a runtime."
      >
        <span className="app-chip">Read-only</span>
        <span className="app-chip app-chip--warn">Browser-local</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="appearance-title">
        <header className="app-panel-head">
          <h2 id="appearance-title">Appearance</h2>
          <span>Follows your device by default</span>
        </header>
        <div className="app-setting-row">
          <div>
            <strong id="theme-setting-label">Theme</strong>
            <p>System mode follows the device preference and updates live.</p>
          </div>
          <ThemeToggle />
        </div>
      </section>

      <section className="app-panel" aria-labelledby="behavior-title">
        <header className="app-panel-head">
          <h2 id="behavior-title">Console behavior</h2>
          <span>Saved in this browser</span>
        </header>

        <div className="app-setting-row">
          <div>
            <strong id="density-setting-label">Compact density</strong>
            <p>Tightens table rows and panel padding for dense review sessions.</p>
          </div>
          <Switch.Root
            className="app-switch"
            checked={density === "compact"}
            onCheckedChange={(next) => {
              const value: Density = next ? "compact" : "comfortable";
              setDensityState(value);
              setDensity(value);
            }}
            aria-labelledby="density-setting-label"
          >
            <Switch.Thumb className="app-switch-thumb" />
          </Switch.Root>
        </div>

        <div className="app-setting-row">
          <div>
            <strong id="motion-setting-label">Reduce motion</strong>
            <p>Disables page and chart transitions on this device.</p>
          </div>
          <Switch.Root
            className="app-switch"
            checked={reduced}
            onCheckedChange={(next) => {
              setReducedState(next);
              setReducedMotion(next);
            }}
            aria-labelledby="motion-setting-label"
          >
            <Switch.Thumb className="app-switch-thumb" />
          </Switch.Root>
        </div>

        <p className="app-panel-note">
          These two preferences are stored in this browser so they survive a
          reload. They never reach a runtime, and clearing site data resets
          them.
        </p>
      </section>

      <section className="app-panel" aria-labelledby="settings-title">
        <header className="app-panel-head">
          <h2 id="settings-title">Workspace</h2>
          <span>{workspace.simulated ? "Fixture values" : "From the snapshot"}</span>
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
          change. The console reads the snapshot and never writes it back.
        </p>
      </section>
    </div>
  );
}
