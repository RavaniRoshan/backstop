import { useState } from "react";
import { PageHead } from "@/components/app/PageHead";
import { RequestChart } from "@/components/app/RequestChart";
import { formatNumber } from "@/lib/format";
import { simulatedTelemetry, type SeriesPoint } from "@/lib/telemetry";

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
  const series = simulatedTelemetry.series(range);
  const { allowed, blocked, total, peak, rate } = summarize(series);

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Analytics"
        lede="Request volume and the blocked share across the simulated window. Change the range to compare steady state with a burst."
      >
        <span className="app-chip">Fixture window</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <div className="app-toolbar">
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
          <h2 id="analytics-chart-title">Request distribution</h2>
          <span>{ranges.find((item) => item.id === range)?.label}</span>
        </header>
        <RequestChart
          series={series}
          label={`Simulated request distribution for the last ${range}`}
        />
      </section>

      <section className="app-panel">
        <header className="app-panel-head">
          <h2>Reading the chart</h2>
          <span>Same fixture, three windows</span>
        </header>
        <p className="app-panel-note">
          Blocked volume is concentrated in the burst intervals, which is what
          a budget ceiling looks like from the outside: traffic keeps arriving,
          and the guardrail stops the part that no longer fits.
        </p>
      </section>
    </div>
  );
}
