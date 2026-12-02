import { useEffect, useMemo, useState } from "react";
import { Select } from "@base-ui-components/react/select";
import { Dialog } from "@base-ui-components/react/dialog";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type FilterFn,
  type SortingState,
} from "@tanstack/react-table";
import { toast } from "sonner";
import { ChevronDown, X } from "@backstop/icons";
import { StatusPill } from "./StatusPill";
import type { Outcome, RequestRow } from "@/lib/telemetry";
import { formatNumber } from "@/lib/format";

type Filter = "all" | Outcome;

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "allowed", label: "Allowed" },
  { id: "blocked", label: "Blocked" },
  { id: "circuit_open", label: "Circuit open" },
];

const columns: ColumnDef<RequestRow>[] = [
  {
    accessorKey: "time",
    header: "Time",
    cell: ({ getValue }) => <span className="mono">{getValue<string>()}</span>,
  },
  {
    accessorKey: "id",
    header: "Request",
    enableSorting: false,
    cell: ({ getValue }) => <span className="mono">{getValue<string>()}</span>,
  },
  {
    accessorKey: "agent",
    header: "Agent",
    enableSorting: false,
    cell: ({ getValue }) => <strong>{getValue<string>()}</strong>,
  },
  {
    accessorKey: "provider",
    header: "Provider",
    enableSorting: false,
  },
  {
    accessorKey: "policy",
    header: "Policy",
    enableSorting: false,
    cell: ({ getValue }) => <span className="mono">{getValue<string>()}</span>,
  },
  {
    accessorKey: "outcome",
    header: "Outcome",
    enableSorting: false,
    cell: ({ getValue }) => <StatusPill status={getValue<Outcome>()} />,
  },
  {
    accessorKey: "tokens",
    header: "Tokens",
    cell: ({ getValue }) => (
      <span className="num">{formatNumber(getValue<number>())}</span>
    ),
  },
  {
    accessorKey: "latencyMs",
    header: "Latency",
    cell: ({ getValue }) => <span className="num">{getValue<number>()} ms</span>,
  },
];

const searchRows: FilterFn<RequestRow> = (row, _columnId, filterValue: string) => {
  const needle = String(filterValue ?? "").trim().toLowerCase();
  if (!needle) return true;
  const item = row.original;
  return [item.id, item.agent, item.model, item.policy]
    .join(" ")
    .toLowerCase()
    .includes(needle);
};

export function RequestsExplorer({ rows }: { rows: RequestRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [provider, setProvider] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "time", desc: true }]);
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

  const columnFilters = useMemo(() => {
    const list: { id: string; value: string }[] = [];
    if (filter !== "all") list.push({ id: "outcome", value: filter });
    if (provider !== "all") list.push({ id: "provider", value: provider });
    return list;
  }, [filter, provider]);

  const providerOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        rows
          .map((item) => item.provider)
          .filter((name): name is string => Boolean(name)),
      ),
    ).sort();
    return [
      { value: "all", label: "All providers" },
      ...names.map((name) => ({ value: name, label: name })),
    ];
  }, [rows]);

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, globalFilter: query, columnFilters },
    onSortingChange: setSorting,
    onGlobalFilterChange: setQuery,
    globalFilterFn: searchRows,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const visible = table.getRowModel().rows.map((item) => item.original);
  const row = visible.find((item) => item.id === selected) ?? null;
  const dirty = query !== "" || filter !== "all" || provider !== "all";

  function reset() {
    setQuery("");
    setFilter("all");
    setProvider("all");
    setSelected(null);
    setSorting([{ id: "time", desc: true }]);
    toast("Filters cleared", { description: "Showing the full fixture window." });
  }

  return (
    <>
      <section className="app-panel" aria-labelledby="requests-title">
        <header className="app-panel-head">
          <h2 id="requests-title">Recent decisions</h2>
          <span>
            {visible.length} of {rows.length}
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

          <div className="app-select">
            <span id="provider-select-label">Provider</span>
            <Select.Root
              value={provider}
              onValueChange={(value) => setProvider(String(value ?? "all"))}
            >
              <Select.Trigger
                className="app-select-trigger"
                aria-labelledby="provider-select-label"
              >
                <Select.Value />
                <Select.Icon className="app-select-icon">
                  <ChevronDown size={12} aria-hidden="true" />
                </Select.Icon>
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner sideOffset={4} align="end" alignItemWithTrigger={false}>
                  <Select.Popup className="app-theme app-select-popup">
                    <Select.List>
                      {providerOptions.map((item) => (
                        <Select.Item key={item.value} value={item.value} className="app-select-item">
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator className="app-select-check">
                            ✓
                          </Select.ItemIndicator>
                        </Select.Item>
                      ))}
                    </Select.List>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </div>

          {dirty && (
            <button type="button" className="app-reset" onClick={reset}>
              Clear
            </button>
          )}
        </div>

        <div
          className="app-table-wrap"
          role="region"
          aria-label="Recent decisions table"
          tabIndex={0}
        >
          <table className="app-table">
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    return (
                      <th scope="col" key={header.id}>
                        {canSort ? (
                          <button
                            type="button"
                            className="app-sort"
                            onClick={() => header.column.toggleSorting(sorted === "asc")}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sorted === "asc" ? " ↑" : sorted === "desc" ? " ↓" : ""}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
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
                  <td>{item.provider ?? "—"}</td>
                  <td className="mono">{item.policy}</td>
                  <td>
                    <StatusPill status={item.outcome} />
                  </td>
                  <td className="num">{formatNumber(item.tokens)}</td>
                  <td className="num">
                    {item.latencyMs === null ? "—" : `${item.latencyMs} ms`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {visible.length === 0 && (
            <p className="app-empty">
              No request matches these filters.{" "}
              <button type="button" onClick={reset}>
                Clear them
              </button>{" "}
              to see all {rows.length} records.
            </p>
          )}
        </div>
      </section>

      <Dialog.Root
        open={row !== null}
        onOpenChange={(next) => {
          if (!next) setSelected(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="app-theme app-inspector-backdrop" />
          <Dialog.Popup
            className="app-theme app-inspector"
            aria-label="Request decision detail"
          >
            <header className="app-inspector-head">
              <div>
                <p className="app-eyebrow">Decision</p>
                <h2 className="mono">{row ? row.id : "Request"}</h2>
              </div>
              <Dialog.Close
                className="app-inspector-close"
                aria-label="Close decision detail"
              >
                <X size={16} aria-hidden="true" />
              </Dialog.Close>
            </header>

            {row ? (
              <>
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
                      {row.provider ?? "not recorded"}
                      {row.model ? ` · ${row.model}` : ""}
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
                    <dd className="num">
                      {row.latencyMs === null ? "not recorded" : `${row.latencyMs} ms`}
                    </dd>
                  </div>
                </dl>
                <p className="app-inspector-note">{describe(row)}</p>
              </>
            ) : null}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function describe(row: RequestRow) {
  const provider = row.provider ?? "the provider";
  if (row.outcome === "blocked") {
    return `The request did not fit under ${row.policy}; Backstop raised a budget error before dispatch. No provider call was made.`;
  }
  if (row.outcome === "circuit_open") {
    return `A failure threshold had been reached for ${provider}, so ${row.policy} failed fast in-process.`;
  }
  return `${formatNumber(row.tokens)} tokens were admitted under ${row.policy} and the call was dispatched to ${provider}.`;
}
