import type { CSSProperties } from "react";
import type { SeriesPoint } from "@/lib/telemetry";

export function RequestChart({
  series,
  label,
}: {
  series: SeriesPoint[];
  label: string;
}) {
  const max = Math.max(...series.map((point) => point.allowed + point.blocked), 1);

  return (
    <figure className="app-chart">
      <div
        className="app-bars"
        role="img"
        aria-label={`${label}. ${series
          .map(
            (point) =>
              `${point.label}: ${point.allowed} allowed, ${point.blocked} blocked`,
          )
          .join(". ")}`}
      >
        {series.map((point, index) => {
          const total = point.allowed + point.blocked;
          const stack = total ? (total / max) * 100 : 0;
          const blockedShare = total ? (point.blocked / total) * 100 : 0;

          return (
            <div className="app-bar-col" key={point.label}>
              <div
                className="app-bar-stack"
                style={
                  {
                    height: `${stack}%`,
                    "--i": index,
                  } as CSSProperties
                }
                title={`${point.label} — ${point.allowed} allowed, ${point.blocked} blocked`}
              >
                <div
                  className="app-bar-blocked"
                  style={{ height: `${Math.max(1.5, blockedShare)}%` }}
                />
                <div className="app-bar-allowed" style={{ flex: 1 }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="app-axis" aria-hidden="true">
        {series.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
      <figcaption className="app-legend">
        <span>
          <i className="is-allowed" aria-hidden="true" />
          Allowed
        </span>
        <span>
          <i className="is-blocked" aria-hidden="true" />
          Blocked
        </span>
      </figcaption>
    </figure>
  );
}
