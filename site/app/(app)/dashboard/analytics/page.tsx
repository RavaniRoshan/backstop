import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { RequestChart } from "@/components/app/RequestChart";
import { simulatedTelemetry } from "@/lib/telemetry";
import { formatNumber, percentOf } from "@/lib/format";

export const metadata: Metadata = {
  title: "Analytics",
  description:
    "Simulated request analytics across 24 hours, 7 days and 30 days with allowed and blocked call breakdowns.",
};

function totals(series: { allowed: number; blocked: number }[]) {
  return series.reduce(
    (sum, point) => {
      sum.allowed += point.allowed;
      sum.blocked += point.blocked;
      return sum;
    },
    { allowed: 0, blocked: 0 },
  );
}

export default function AnalyticsPage() {
  const day = simulatedTelemetry.series("24h");
  const week = simulatedTelemetry.series("7d");
  const month = simulatedTelemetry.series("30d");
  const monthTotals = totals(month);
  const blockedShare = percentOf(
    monthTotals.blocked,
    monthTotals.allowed + monthTotals.blocked,
  );

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Analytics"
        lede="Volume trends for the wrapped clients. Buckets come from a local fixture and are labelled simulated throughout."
      >
        <span className="app-chip">Read-only</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-kpis" aria-label="30 day totals">
        <article className="app-kpi">
          <p>Allowed</p>
          <strong>{formatNumber(monthTotals.allowed)}</strong>
          <span>Admitted calls · 30 days</span>
        </article>
        <article className="app-kpi app-kpi--warning">
          <p>Blocked</p>
          <strong>{formatNumber(monthTotals.blocked)}</strong>
          <span>Budget, policy or breaker rejection</span>
        </article>
        <article className="app-kpi">
          <p>Blocked share</p>
          <strong>{blockedShare}</strong>
          <span>Of all decisions</span>
        </article>
        <article className="app-kpi">
          <p>Buckets</p>
          <strong>{month.length}</strong>
          <span>Weekly aggregation</span>
        </article>
      </section>

      <section className="app-panel" aria-labelledby="day-title">
        <header className="app-panel-head">
          <h2 id="day-title">Last 24 hours</h2>
          <span>Hourly buckets · simulated</span>
        </header>
        <RequestChart
          series={day}
          label="Simulated hourly request volume over the last 24 hours"
        />
      </section>

      <div className="app-grid app-grid--even">
        <section className="app-panel" aria-labelledby="week-title">
          <header className="app-panel-head">
            <h2 id="week-title">Last 7 days</h2>
            <span>Daily buckets · simulated</span>
          </header>
          <RequestChart
            series={week}
            label="Simulated daily request volume over the last 7 days"
          />
        </section>

        <section className="app-panel" aria-labelledby="month-title">
          <header className="app-panel-head">
            <h2 id="month-title">Last 30 days</h2>
            <span>Weekly buckets · simulated</span>
          </header>
          <RequestChart
            series={month}
            label="Simulated daily request volume over the last 30 days"
          />
        </section>
      </div>

      <p className="app-note">
        <strong>Simulated data.</strong> Backstop exposes counters and events
        from the local process; this fixture stands in for a populated
        deployment. Historic aggregation beyond the local ring buffer depends on
        your own metrics pipeline, so treat these trends as a layout preview.
      </p>
    </div>
  );
}
