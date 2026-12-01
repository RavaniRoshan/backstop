"use client";

import { useEffect, useMemo, useState } from "react";
import { StatusPill } from "./StatusPill";
import type { Outcome, RequestRow } from "@/lib/telemetry";
import { formatNumber } from "@/lib/format";

type SortKey = "time" | "tokens" | "latency";
type Filter = "all" | Outcome;

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "allowed", label: "Allowed" },
  { id: "blocked", label: "Blocked" },
  { id: "circuit_open", label: "Circuit open" },
];

export function RequestsExplorer({ rows }: { rows: RequestRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [provider, setProvider] = useState("all");
  const [sort, setSort] = useState<SortKey>("time");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [selected, setSelected] = useState<string | null>(null);

  // Filters survive a reload and can be shared: state is mirrored into the query string.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") ?? "");
    const outcome = params.get("outcome");
    if (outcome === "allowed" || outcome === "blocked" || outcome === "circuit_open") {
      setFilter(outcome);
    }
    const who = params.get("provider");
    if (who) setProvider(who);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (filter !== "all") params.set("outcome", filter);
    if (provider !== "all") params.set("provider", provider);
    const next = params.toString();
    window.history.replaceState(null, "", next ? `?${next}` : window.location.pathname);
  }, [query, filter, provider]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (filter !== "all" && row.outcome !== filter) return false;
      if (provider !== "all" && row.provider !== provider) return false;
      if (!needle) return true;
      return [row.id, row.agent, row.model, row.policy]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
    const sign = direction === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sort === "tokens") return (a.tokens - b.tokens) * sign;
      if (sort === "latency") return (a.latencyMs - b.latencyMs) * sign;
      return a.time.localeCompare(b.time) * sign;
    });
  }, [rows, query, filter, provider, sort, direction]);

  const row = visible.find((item) => item.id === selected) ?? null;
  const dirty = query !== "" || filter !== "all" || provider !== "all";

  function sortBy(key: SortKey) {
    if (sort === key) {
      setDirection((value) => (value === "asc" ? "desc" : "asc"));
    } else {
      setSort(key);
      setDirection(key === "time" ? "desc" : "asc");
    }
  }

  function reset() {
    setQuery("");
    setFilter("all");
    setProvider("all");
    setSelected(null);
  }

  const arrow = (key: SortKey) =>
    sort === key ? (direction === "asc" ? " ↑" : " ↓") : "";

  return (
    <>
      <section className="app-panel" aria-labelledby="requests-title">
        <header className="app-panel-head">
          <h2 id="requests-title">Recent decisions</h2>
          <span>
            {visible.length} of {rows.length} · simulated
          </span>
        </header>

        <div className="app-toolbar">
          <label className="app-search">
            <span className="sr-only">Search requests</span>
            <input
              type="search"
              value={query}
              placeholder="Search id, agent, model or policy"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>

          <div className="app-segment" role="group" aria-label="Filter by outcome">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label className="app-select">
            <span>Provider</span>
            <select value={provider} onChange={(event) => setProvider(event.target.value)}>
              <option value="all">All providers</option>
              <option value="OpenAI">OpenAI</option>
              <option value="Anthropic">Anthropic</option>
            </select>
          </label>

          {dirty && (
            <button type="button" className="app-reset" onClick={reset}>
              Clear
            </button>
          )}
        </div>

        <div className="app-table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">
                  <button type="button" className="app-sort" onClick={() => sortBy("time")}>
                    Time{arrow("time")}
                  </button>
                </th>
                <th scope="col">Request</th>
                <th scope="col">Agent</th>
                <th scope="col">Provider</th>
                <th scope="col">Policy</th>
                <th scope="col">Outcome</th>
                <th scope="col">
                  <button type="button" className="app-sort" onClick={() => sortBy("tokens")}>
                    Tokens{arrow("tokens")}
                  </button>
                </th>
                <th scope="col">
                  <button type="button" className="app-sort" onClick={() => sortBy("latency")}>
                    Latency{arrow("latency")}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr
                  key={item.id}
                  tabIndex={0}
                  aria-selected={item.id === selected}
                  onClick={() => setSelected(item.id === selected ? null : item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelected(item.id === selected ? null : item.id);
                    }
                  }}
                >
                  <td className="mono">{item.time}</td>
                  <td className="mono">{item.id}</td>
                  <td>
                    <strong>{item.agent}</strong>
                  </td>
                  <td>{item.provider}</td>
                  <td className="mono">{item.policy}</td>
                  <td>
                    <StatusPill status={item.outcome} />
                  </td>
                  <td className="num">{formatNumber(item.tokens)}</td>
                  <td className="num">{item.latencyMs} ms</td>
                </tr>
              ))}
            </tbody>
          </table>

          {visible.length === 0 && (
            <p className="app-empty">
              No request matches these filters. <button type="button" onClick={reset}>Clear them</button> to see all {rows.length} records.
            </p>
          )}
        </div>
      </section>

      <section className="app-panel" aria-live="polite">
        <header className="app-panel-head">
          <h2>Decision detail</h2>
          <span>{row ? row.id : "Select a row"}</span>
        </header>

        {row ? (
          <dl className="app-detail">
            <div>
              <dt>Outcome</dt>
              <dd>
                <StatusPill status={row.outcome} />
              </dd>
            </div>
            <div>
              <dt>Agent</dt>
              <dd>{row.agent}</dd>
            </div>
            <div>
              <dt>Provider</dt>
              <dd>
                {row.provider} · {row.model}
              </dd>
            </div>
            <div>
              <dt>Policy</dt>
              <dd className="mono">{row.policy}</dd>
            </div>
            <div>
              <dt>Tokens</dt>
              <dd className="num">{formatNumber(row.tokens)}</dd>
            </div>
            <div>
              <dt>Latency</dt>
              <dd className="num">{row.latencyMs} ms</dd>
            </div>
            <div className="app-detail-wide">
              <dt>What happened</dt>
              <dd>{describe(row)}</dd>
            </div>
          </dl>
        ) : (
          <p className="app-panel-note">
            Choose any row in the table to inspect the decision. Selection does
            not change the fixture.
          </p>
        )}
      </section>
    </>
  );
}

function describe(row: RequestRow) {
  if (row.outcome === "blocked") {
    return `The request did not fit under ${row.policy}; Backstop raised a budget error before dispatch. No provider call was made.`;
  }
  if (row.outcome === "circuit_open") {
    return `A failure threshold had been reached for ${row.provider}, so ${row.policy} failed fast in-process after ${row.latencyMs} ms.`;
  }
  return `${formatNumber(row.tokens)} tokens were admitted under ${row.policy} and the call was dispatched to ${row.provider}.`;
}
