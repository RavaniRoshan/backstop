import { useEffect, useRef } from "react";
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";
import type { SeriesPoint } from "@/lib/telemetry";
import { useResolvedTheme } from "@/lib/use-theme";
import { formatNumber } from "@/lib/format";

const HEIGHT = 230;

function color(style: CSSStyleDeclaration, token: string, fallback: string) {
  return style.getPropertyValue(token).trim() || fallback;
}

/**
 * A time-series view of the fixture. uPlot renders to canvas, so the visible
 * series also ship as a screen-reader summary below the figure.
 */
export function TrafficChart({ series, label }: { series: SeriesPoint[]; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const theme = useResolvedTheme();

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const style = getComputedStyle(el);
    const violet = color(style, "--violet", "#3f6212");
    const danger = color(style, "--danger", "#b91c1c");
    const grid = color(style, "--grid-line", "#ecece6");
    const muted = color(style, "--muted-2", "#7a817c");
    const axis = color(style, "--line", "#d6d8d2");

    const data: uPlot.AlignedData = [
      series.map((_, index) => index),
      series.map((point) => point.allowed),
      series.map((point) => point.blocked),
    ];

    const options: uPlot.Options = {
      width: el.clientWidth || 640,
      height: HEIGHT,
      padding: [14, 28, 0, 0],
      legend: { show: false },
      cursor: {
        y: false,
        points: { size: 5 },
      },
      scales: { x: { time: false } },
      axes: [
        {
          stroke: muted,
          font: '10px "Geist Mono", ui-monospace, monospace',
          grid: { stroke: grid, width: 1 },
          ticks: { stroke: axis, width: 1, size: 4 },
          values: (_self, splits) =>
            splits.map((index) => series[Math.round(index)]?.label ?? ""),
          gap: 8,
        },
        {
          stroke: muted,
          font: '10px "Geist Mono", ui-monospace, monospace',
          grid: { stroke: grid, width: 1 },
          ticks: { stroke: axis, width: 1, size: 4 },
          size: 44,
          values: (_self, splits) =>
            splits.map((value) =>
              value >= 1000 ? `${Math.round(value / 100) / 10}k` : String(value),
            ),
        },
      ],
      series: [
        {},
        {
          label: "Allowed",
          stroke: violet,
          width: 1.6,
          fill: `${violet}1f`,
          points: { show: false },
        },
        {
          label: "Blocked",
          stroke: danger,
          width: 1.6,
          fill: `${danger}18`,
          points: { show: false },
        },
      ],
    };

    const chart = new uPlot(options, data, el);

    const observer = new ResizeObserver(() => {
      if (!el.clientWidth) return;
      chart.setSize({ width: el.clientWidth, height: HEIGHT });
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.destroy();
    };
  }, [series, theme]);

  return (
    <figure className="app-chart">
      <div
        className="app-uplot"
        ref={host}
        role="img"
        aria-label={`${label}. ${series
          .map(
            (point) =>
              `${point.label}: ${formatNumber(point.allowed)} allowed, ${formatNumber(point.blocked)} blocked`,
          )
          .join(". ")}`}
      />
      <figcaption className="app-legend">
        <span>
          <i className="is-allowed" aria-hidden="true" />
          Allowed
        </span>
        <span>
          <i className="is-blocked" aria-hidden="true" />
          Blocked
        </span>
        <em>Hover the series to inspect a bucket</em>
      </figcaption>
    </figure>
  );
}
