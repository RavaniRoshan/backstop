
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Pause, Play, RotateCcw, SkipForward } from "@backstop/icons";
import { StatusPill } from "./StatusPill";
import type { RequestRow } from "@/lib/telemetry";
import { formatNumber } from "@/lib/format";

/**
 * A deterministic replay of the fixture's request tail. Nothing here reads a
 * live process; the sequence and its timing are identical on every run.
 */
export function LiveTrace({ rows }: { rows: RequestRow[] }) {
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(true);
  const timer = useRef<number | null>(null);

  const step = useCallback(() => {
    setCount((value) => Math.min(rows.length, value + 1));
  }, [rows.length]);

  useEffect(() => {
    if (!playing || count >= rows.length) return;
    timer.current = window.setTimeout(step, 900);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [playing, count, rows.length, step]);

  const visible = rows.slice(0, count).reverse();
  const finished = count >= rows.length;
  const allowed = visible.filter((row) => row.outcome === "allowed").length;
  const blocked = visible.length - allowed;

  return (
    <section className="app-panel" aria-labelledby="tail-title">
      <header className="app-panel-head">
        <h2 id="tail-title">Live tail</h2>
        <span>
          {count} of {rows.length}
        </span>
      </header>

      <div className="app-toolbar">
        <button
          type="button"
          className="app-segment-solo"
          onClick={() => {
            if (finished) {
              setCount(0);
              setPlaying(true);
              return;
            }
            setPlaying((value) => !value);
          }}
        >
          {finished ? <RotateCcw size={13} /> : playing ? <Pause size={13} /> : <Play size={13} />}
          {finished ? "Replay" : playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          className="app-segment-solo"
          onClick={() => {
            setPlaying(false);
            step();
          }}
          disabled={finished}
        >
          <SkipForward size={13} />
          Step
        </button>
        <button
          type="button"
          className="app-segment-solo"
          onClick={() => {
            setCount(0);
            setPlaying(true);
            toast("Replay started", {
              description: "Same fixture sequence, same timing.",
            });
          }}
        >
          <RotateCcw size={13} />
          Reset
        </button>

        <span className="app-toolbar-meta">
          {allowed} allowed · {blocked} held
        </span>
      </div>

      <div className="app-table-wrap" role="region" aria-label="Data table" tabIndex={0}>
        <table className="app-table">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Agent</th>
              <th scope="col">Provider</th>
              <th scope="col">Policy</th>
              <th scope="col">Decision</th>
              <th scope="col">Tokens</th>
              <th scope="col">Latency</th>
            </tr>
          </thead>
          <tbody aria-live="polite">
            {visible.map((row) => (
              <tr key={row.id}>
                <td className="mono">{row.time}</td>
                <td>
                  <strong>{row.agent}</strong>
                </td>
                <td>{row.provider ?? "—"}</td>
                <td className="mono">{row.policy}</td>
                <td>
                  <StatusPill status={row.outcome} />
                </td>
                <td className="num">{formatNumber(row.tokens)}</td>
                <td className="num">
                  {row.latencyMs === null ? "—" : `${row.latencyMs} ms`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {count === 0 && (
          <p className="app-empty">
            The trace starts paused at zero. Press Play to replay the fixture;
            no provider is contacted.
          </p>
        )}
      </div>
    </section>
  );
}
