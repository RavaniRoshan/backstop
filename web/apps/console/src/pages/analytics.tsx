import { useState } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHead } from "@/components/app/PageHead";
import { TrafficChart } from "@/components/app/TrafficChart";
import { formatNumber } from "@/lib/format";
import { telemetry, workspace, type SeriesPoint } from "@/lib/telemetry";

type Range = "24h" | "7d" | "30d";

const ranges: { id: Range; label: string }[] = [
  { id: "24h", label: "24 hours" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

function summarize(series: SeriesPoint[]) {
  const allowed = series.reduce((total, point) => total + point.allowed, 0);
  const blocked = series.reduce((total, point) => total + point.blocked, 0);
  const total = allowed + blocked;
  const peak = series.reduce((max, point) => Math.max(max, point.allowed), 0);
  return { allowed, blocked, total, peak, rate: total ? (blocked / total) * 100 : 0 };
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>("24h");
  const series = telemetry.series(range);
  const { allowed, blocked, total, peak, rate } = summarize(series);

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Analytics"
        lede="Request volume and the blocked share across the selected window. Change the range to compare steady state with a burst."
      >
        <span className="app-chip">
          {workspace.simulated ? "Fixture window" : workspace.label}
        </span>
      </PageHead>

      {series.length === 0 ? (
        <EmptyState title="No traffic recorded">
          The selected window has no decisions. Connect a telemetry adapter to
          populate this view; the range control stays here for when data arrives.
        </EmptyState>
      ) : (
        <>
      <div className="app-toolbar">
        {workspace.simulated ? (
          <div className="app-segment" role="group" aria-label="Select time range">
            {ranges.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={range === item.id}
                onClick={() => setRange(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="app-chip">Rolling runtime window</span>
        )}
        <span className="app-toolbar-meta">
          {formatNumber(total)} decisions · {rate.toFixed(1)}% blocked
        </span>
      </div>

      <section className="app-kpis" aria-label="Window metrics">
        <article className="app-kpi">
          <p>Allowed</p>
          <strong>{formatNumber(allowed)}</strong>
          <span>Dispatched to a provider</span>
        </article>
        <article className="app-kpi app-kpi--warning">
          <p>Blocked</p>
          <strong>{formatNumber(blocked)}</strong>
          <span>Stopped before dispatch</span>
        </article>
        <article className="app-kpi">
          <p>Blocked share</p>
          <strong>{rate.toFixed(1)}%</strong>
          <span>Of all decisions</span>
        </article>
        <article className="app-kpi">
          <p>Peak bucket</p>
          <strong>{formatNumber(peak)}</strong>
          <span>Allowed in one interval</span>
        </article>
      </section>

      <section className="app-panel" aria-labelledby="analytics-chart-title">
        <header className="app-panel-head">
          <h2 id="analytics-chart-title">Request volume</h2>
          <span>{ranges.find((item) => item.id === range)?.label}</span>
        </header>
        <TrafficChart
          series={series}
          label={`Request volume for the last ${range}`}
        />
      </section>

      <section className="app-panel">
        <header className="app-panel-head">
          <h2>Reading the chart</h2>
          <span>{workspace.simulated ? "Same fixture, three windows" : "Live samples"}</span>
        </header>
        <p className="app-panel-note">
          {workspace.simulated
            ? "Blocked volume is concentrated in the burst intervals, which is what a budget ceiling looks like from the outside: traffic keeps arriving, and the guardrail stops the part that no longer fits."
            : "This chart reads the runtime's rolling sample ring. The range chips are hidden because the snapshot carries one window; restarting the process resets it."}
        </p>
      </section>
        </>
      )}
    </div>
  );
}
