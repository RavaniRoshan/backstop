
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "@backstop/icons";
import { toast } from "sonner";
import { StatusPill } from "@/components/app/StatusPill";
import { formatNumber } from "@/lib/format";
import {
  defaultConfig,
  presets,
  runSimulation,
  sliceResult,
  type SimConfig,
} from "@/lib/simulation";

type Field = {
  key: keyof SimConfig;
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
};

const fields: Field[] = [
  {
    key: "budgetTokens",
    label: "Token budget",
    hint: "The session ceiling the wrapper enforces.",
    min: 5_000,
    max: 200_000,
    step: 5_000,
    format: (value) => `${formatNumber(value)} tokens`,
  },
  {
    key: "requests",
    label: "Requests",
    hint: "How many calls the agent attempts.",
    min: 5,
    max: 100,
    step: 1,
    format: (value) => `${value} calls`,
  },
  {
    key: "tokensPerRequest",
    label: "Tokens per request",
    hint: "Charged against the budget before dispatch.",
    min: 100,
    max: 4_000,
    step: 100,
    format: (value) => `${formatNumber(value)} tokens`,
  },
  {
    key: "concurrency",
    label: "Concurrency",
    hint: "Slots available for calls in flight.",
    min: 1,
    max: 10,
    step: 1,
    format: (value) => `${value} slot${value === 1 ? "" : "s"}`,
  },
  {
    key: "failureRate",
    label: "Provider failure rate",
    hint: "Share of dispatched calls that fail. 0% disables failures.",
    min: 0,
    max: 100,
    step: 5,
    format: (value) => (value === 0 ? "Never" : `${value}%`),
  },
  {
    key: "breakerThreshold",
    label: "Breaker threshold",
    hint: "Consecutive failures before the breaker opens.",
    min: 1,
    max: 10,
    step: 1,
    format: (value) => `${value} failures`,
  },
];

const queryKeys: Record<keyof SimConfig, string> = {
  budgetTokens: "budget",
  requests: "requests",
  tokensPerRequest: "tokens",
  concurrency: "concurrency",
  failureRate: "fail",
  breakerThreshold: "threshold",
};

function budgetLiteral(value: number) {
  return value.toLocaleString("en-US").replaceAll(",", "_");
}

function configFromQuery(): SimConfig | null {
  const params = new URLSearchParams(window.location.search);
  if (!params.size) return null;
  const next = { ...defaultConfig };
  for (const field of fields) {
    const raw = params.get(queryKeys[field.key]);
    if (raw === null) continue;
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    next[field.key] = Math.min(field.max, Math.max(field.min, value));
  }
  return next;
}

export function Playground() {
  const [config, setConfig] = useState<SimConfig>(defaultConfig);
  const [activePreset, setActivePreset] = useState("runaway");
  const [visible, setVisible] = useState(Number.POSITIVE_INFINITY);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);
  const interacted = useRef(false);

  const full = useMemo(() => runSimulation(config), [config]);
  const total = full.events.length;
  const shown =
    visible >= total ? full : sliceResult(full, visible, config.budgetTokens);
  const started = visible >= total ? total : visible;

  useEffect(() => {
    const fromQuery = configFromQuery();
    if (fromQuery) {
      setConfig(fromQuery);
      setActivePreset("");
    }
  }, []);

  useEffect(() => {
    if (!interacted.current) return;
    const params = new URLSearchParams();
    for (const field of fields) {
      params.set(queryKeys[field.key], String(config[field.key]));
    }
    window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
  }, [config]);

  useEffect(() => {
    if (!playing) return;
    if (visible >= total) {
      setPlaying(false);
      return;
    }
    timer.current = window.setTimeout(() => {
      setVisible((value) => Math.min(total, value + 1));
    }, 140);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [playing, visible, total]);

  const play = useCallback(() => {
    if (visible >= total) {
      setVisible(0);
      setPlaying(true);
      return;
    }
    setPlaying((value) => !value);
  }, [visible, total]);

  const step = useCallback(() => {
    setPlaying(false);
    setVisible((value) => Math.min(total, value + 1));
  }, [total]);

  const proof = `pip install "backstop-ai"
backstop verify`;

  function update(key: keyof SimConfig, value: number) {
    interacted.current = true;
    setActivePreset("");
    setPlaying(false);
    setVisible(Number.POSITIVE_INFINITY);
    setConfig((current) => ({ ...current, [key]: value }));
  }

  function applyPreset(id: string) {
    const preset = presets.find((entry) => entry.id === id);
    if (!preset) return;
    interacted.current = true;
    setConfig(preset.config);
    setActivePreset(id);
    setPlaying(false);
    setVisible(Number.POSITIVE_INFINITY);
  }

  function reset() {
    interacted.current = true;
    setConfig(defaultConfig);
    setActivePreset("runaway");
    setPlaying(false);
    setVisible(Number.POSITIVE_INFINITY);
  }

  function exportConfig() {
    const payload = JSON.stringify(
      { note: "Browser simulation, not live enforcement.", config },
      null,
      2,
    );
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "backstop-simulation.json";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Simulation exported", {
      description: "backstop-simulation.json downloaded from this browser.",
    });
  }

  const finished = started >= total;

  return (
    <div className="play">
      <div className="play-grid">
        <section className="app-panel" aria-labelledby="play-config-title">
          <header className="app-panel-head">
            <h2 id="play-config-title">Configuration</h2>
            <span>Deterministic</span>
          </header>
          <div className="app-panel-body">
            <div className="play-presets">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`play-preset${
                    activePreset === preset.id ? " is-active" : ""
                  }`}
                  onClick={() => applyPreset(preset.id)}
                  aria-pressed={activePreset === preset.id}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                className="play-preset play-preset--reset"
                onClick={reset}
              >
                <RotateCcw size={12} aria-hidden="true" />
                Reset
              </button>
            </div>

            <p className="play-preset-hint">
              {presets.find((preset) => preset.id === activePreset)?.hint ??
                "Custom configuration. Every change re-runs the model instantly."}
            </p>

            <div className="play-fields">
              {fields.map((field) => {
                const value = config[field.key];
                return (
                  <div className="play-field" key={field.key}>
                    <div className="play-field-top">
                      <label htmlFor={`play-${field.key}`}>{field.label}</label>
                      <output htmlFor={`play-${field.key}`}>
                        {field.format(value)}
                      </output>
                    </div>
                    <input
                      id={`play-${field.key}`}
                      type="range"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={value}
                      onChange={(event) =>
                        update(field.key, Number(event.target.value))
                      }
                    />
                    <p>{field.hint}</p>
                  </div>
                );
              })}
            </div>

            <div className="play-actions">
              <button type="button" className="app-segment-solo" onClick={exportConfig}>
                Export config
              </button>
              <a className="app-segment-solo" href="/playground/">
                Clear URL state
              </a>
            </div>
          </div>
        </section>

        <section className="app-panel" aria-labelledby="play-result-title">
          <header className="app-panel-head">
            <h2 id="play-result-title">Result</h2>
            <span>
              {started} of {total} decisions · {shown.breaker} breaker
            </span>
          </header>
          <div className="app-panel-body">
            <dl className="play-kpis">
              <div>
                <dt>Allowed</dt>
                <dd>{shown.allowed}</dd>
              </div>
              <div>
                <dt>Queued</dt>
                <dd>{shown.queued}</dd>
              </div>
              <div>
                <dt>Blocked</dt>
                <dd className="is-danger">{shown.blocked}</dd>
              </div>
              <div>
                <dt>Circuit open</dt>
                <dd className="is-warning">{shown.circuitOpen}</dd>
              </div>
            </dl>

            <div className="play-meter-block">
              <div className="play-meter-top">
                <span>Budget used</span>
                <strong>
                  {formatNumber(shown.tokensUsed)} /{" "}
                  {formatNumber(config.budgetTokens)}
                </strong>
              </div>
              <div className="play-meter" aria-hidden="true">
                <i
                  className={shown.remaining === 0 ? "is-full" : undefined}
                  style={{ width: `${shown.budgetPercent}%` }}
                />
              </div>
              <p>
                {shown.budgetPercent}% used · {formatNumber(shown.remaining)}{" "}
                tokens remaining
              </p>
            </div>

            <div className="play-breaker">
              <div>
                <span>Breaker</span>
                <StatusPill status={shown.breaker} />
              </div>
              <p>
                {shown.breaker === "open"
                  ? "Calls fail fast in-process; no provider request is sent."
                  : shown.breaker === "half-open"
                    ? "One probe is sent. A failure reopens the breaker; a success closes it."
                    : "Calls pass through the breaker until the threshold is hit."}
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="play-grid play-grid--log">
        <section className="app-panel" aria-labelledby="play-log-title">
          <header className="app-panel-head">
            <h2 id="play-log-title">Decision log</h2>
            <span>Arrival order · replayed</span>
          </header>

          <div className="app-toolbar">
            <button type="button" className="app-segment-solo" onClick={play}>
              {finished ? (
                <RotateCcw size={13} aria-hidden="true" />
              ) : playing ? (
                <Pause size={13} aria-hidden="true" />
              ) : (
                <Play size={13} aria-hidden="true" />
              )}
              {finished ? "Replay" : playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              className="app-segment-solo"
              onClick={step}
              disabled={finished}
            >
              <SkipForward size={13} aria-hidden="true" />
              Step
            </button>
            <span className="app-toolbar-meta">
              {started} / {total} · {Math.round((started / Math.max(total, 1)) * 100)}%
            </span>
          </div>

          <ol className="play-log" aria-label="Simulated decision log" tabIndex={0}>
            {shown.events.map((event) => (
              <li key={event.index}>
                <span className="play-log-index">
                  {String(event.index).padStart(2, "0")}
                </span>
                <StatusPill status={event.outcome} />
                <p>{event.detail}</p>
                <span className="play-log-tokens">
                  {formatNumber(event.tokensAfter)}
                </span>
              </li>
            ))}
          </ol>
          {shown.events.length === 0 && (
            <p className="app-empty">
              Nothing replayed yet. Press Play, or Step through one decision at a
              time.
            </p>
          )}
        </section>

        <section className="app-panel" aria-labelledby="play-code-title">
          <header className="app-panel-head">
            <h2 id="play-code-title">Take it to a real wrapper</h2>
            <span>Observed · no key</span>
          </header>
          <div className="app-panel-body">
            <p className="play-code-note">
              The simulation above is a browser model. This is the whole edit
              to run the same ceiling on the real SDK — three changed lines in
              the client factory:
            </p>
            <pre className="play-code play-code--diff" aria-label="Client factory diff">
              <code>
                <span className="play-diff-line is-context">
                  {" from openai import OpenAI"}
                </span>
                <span className="play-diff-line is-add">
                  {"+from backstop import Backstop, BudgetExceededError"}
                </span>
                <span className="play-diff-line is-del">
                  {"-client = OpenAI()"}
                </span>
                <span className="play-diff-line is-add">
                  {`+client = Backstop.wrap(OpenAI(), budget=${budgetLiteral(config.budgetTokens)})`}
                </span>
                <span className="play-diff-line is-context">
                  {" # every existing call site stays as it is"}
                </span>
              </code>
            </pre>
            <p className="play-code-note">
              And one handler where the run ends, so a denial stops that run
              instead of the process. If you already catch{" "}
              <code>OpenAIError</code>, nothing changes:{" "}
              <code>BudgetExceededError</code> is a subclass.
            </p>
            <pre className="play-code play-code--diff" aria-label="Catch site diff">
              <code>
                <span className="play-diff-line is-context">{" try:"}</span>
                <span className="play-diff-line is-context">
                  {"     response = client.chat.completions.create(...)"}
                </span>
                <span className="play-diff-line is-add">
                  {"+except BudgetExceededError:"}
                </span>
                <span className="play-diff-line is-add">
                  {"+    stop_the_run()  # the only other edit"}
                </span>
              </code>
            </pre>

            <p className="play-code-note">
              <strong>Run the proof.</strong> The released wheel carries a
              keyless check: ten calls through a 500-token budget against a
              local mock transport, no key and no network. It proves the
              mechanism, not this page&rsquo;s exact numbers — those are the
              simulation&rsquo;s.
            </p>
            <pre className="play-code" aria-label="Keyless proof command">
              <code>{proof}</code>
            </pre>
            <div className="play-actions">
              <a className="app-segment-solo" href="/docs/quickstart/">
                Quickstart: verify offline
              </a>
              <a className="app-segment-solo" href="/docs/install/">
                Install and compatibility
              </a>
            </div>
            <p className="play-code-note">
              Both deny before dispatch. The simulation&rsquo;s arrival order
              and slot model are not reproduced by the proof; compare the
              decision, not the schedule.
            </p>
          </div>
        </section>
      </div>

      <p className="app-note">
        <strong>Simulated.</strong> This is a deterministic browser model, not
        live enforcement. The same configuration always produces the same run,
        including the failure sequence. It admits calls in arrival order, models
        concurrency as slots, and half-opens the breaker after three rejected
        calls; the real runtime schedules per request and its provider behavior
        is not reproduced here.
      </p>
    </div>
  );
}
