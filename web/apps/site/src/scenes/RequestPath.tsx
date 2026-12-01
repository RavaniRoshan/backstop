'use client';
import React, { useMemo, useState } from 'react';
import { Activity, Braces, Check, Gauge, Layers, RotateCcw, Wifi, X } from 'lucide-react';
import { Badge } from '../vendor/stageshow/controls/Badge';
import { Stage } from '../vendor/stageshow/stage';
import type { Act } from '../vendor/stageshow/act';

type Scenario = 'allow' | 'budget' | 'circuit';
type Outcome = 'pending' | 'allow' | 'deny';
type State = { beat: number; result: Outcome };

const scenarios: { id: Scenario; label: string; fail: number }[] = [
  { id: 'allow', label: 'Admitted', fail: -1 },
  { id: 'budget', label: 'Budget hit', fail: 0 },
  { id: 'circuit', label: 'Circuit open', fail: 1 },
];

const gates = [
  {
    name: 'Budget',
    icon: Gauge,
    pass: 'Reserved 250 tokens',
    fail: 'Ceiling reached',
    note: 'per wrapped client',
  },
  {
    name: 'Circuit',
    icon: Activity,
    pass: 'Closed · 0 failures',
    fail: 'Open · failing fast',
    note: 'transport instance',
  },
  {
    name: 'Admission',
    icon: Layers,
    pass: 'Slot 2 of 4',
    fail: 'Queue holding',
    note: 'priority queue',
  },
];

function script(fail: number) {
  return async function play(a: Act<State>) {
    await a.wait(420);
    a.put({ beat: 1, result: 'pending' });
    await a.wait(620);
    a.put({ beat: 2, result: 'pending' });
    await a.wait(620);
    for (let gate = 0; gate < 3; gate++) {
      a.put({ beat: 3 + gate, result: 'pending' });
      await a.wait(gate === fail ? 1000 : 640);
      if (gate === fail) {
        a.put({ beat: 6, result: 'deny' });
        return;
      }
    }
    await a.wait(260);
    a.put({ beat: 7, result: 'allow' });
  };
}

export function RequestPath() {
  const [scenario, setScenario] = useState<Scenario>('allow');
  const [run, setRun] = useState(0);
  const fail = scenarios.find((s) => s.id === scenario)!.fail;
  const play = useMemo(() => script(fail), [fail]);

  function pick(next: Scenario) {
    setScenario(next);
    setRun((n) => n + 1);
  }

  return (
    <div className="request-path">
      <div className="rp-toolbar">
        <span className="rp-title">
          <i aria-hidden="true" />
          Request lifecycle
        </span>
        <div className="rp-seg" role="group" aria-label="Request outcome">
          {scenarios.map((s) => (
            <button
              type="button"
              key={s.id}
              aria-pressed={scenario === s.id}
              onClick={() => pick(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button className="rp-replay" type="button" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw size={13} aria-hidden="true" />
          Replay
        </button>
      </div>

      <Stage<State>
        key={`${scenario}-${run}`}
        width={1180}
        height={326}
        compact={{ below: 860, width: 380, height: 468 }}
        className="feature-stage rp-stage"
        initial={{ beat: 0, result: 'pending' }}
        poster={{ beat: 7, result: fail === -1 ? 'allow' : 'deny' }}
        script={play}
        play="once"
        accent="var(--violet)"
        tokens={{ '--ss-radius-md': '8px', '--ss-radius-lg': '10px' }}
      >
        {(s, _rect, layout) => {
          if (layout === 'compact') return <CompactView state={s} fail={fail} />;
          const passed = s.beat >= 7 && s.result === 'allow';
          const stopped = s.result === 'deny';
          return (
            <div className="rp-canvas">
              <svg className="rp-rail" viewBox="0 0 1180 352" aria-hidden="true">
                <path d="M250 141H322" />
                <path d="M858 141H930" />
                <path
                  d="M250 141H322"
                  className="rp-rail-fill"
                  data-on={s.beat >= 2 ? 'true' : undefined}
                />
                <path
                  d="M858 141H930"
                  className="rp-rail-fill"
                  data-on={passed ? 'true' : undefined}
                />
              </svg>

              <div className="rp-card rp-client" data-state={s.beat >= 1 ? 'active' : 'idle'}>
                <span className="rp-card-tag">
                  <Braces size={13} aria-hidden="true" />
                  Your process
                </span>
                <strong>SDK client</strong>
                <code>client.responses.create</code>
                <p>Unchanged call site</p>
              </div>

              <div className="rp-transport" data-state={s.beat >= 2 ? 'active' : 'idle'}>
                <div className="rp-transport-head">
                  <span>Backstop transport</span>
                  <Badge tone={stopped ? 'danger' : passed ? 'success' : 'neutral'}>
                    {stopped ? 'Rejected' : passed ? 'Dispatched' : 'Checking'}
                  </Badge>
                </div>
                <div className="rp-gates">
                  {gates.map((gate, index) => {
                    const Icon = gate.icon;
                    const state =
                      s.beat >= 3 + index
                        ? index === fail && s.beat >= 6
                          ? 'fail'
                          : 'pass'
                        : 'wait';
                    return (
                      <div className="rp-gate" key={gate.name} data-state={state}>
                        <span className="rp-gate-icon">
                          <Icon size={15} aria-hidden="true" />
                        </span>
                        <span className="rp-gate-body">
                          <strong>{gate.name}</strong>
                          <small>{state === 'wait' ? gate.note : state === 'fail' ? gate.fail : gate.pass}</small>
                        </span>
                        <span className="rp-gate-mark" aria-hidden="true">
                          {state === 'pass' ? <Check size={13} /> : state === 'fail' ? <X size={13} /> : null}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rp-card rp-provider" data-state={passed ? 'active' : 'idle'}>
                <span className="rp-card-tag">
                  <Wifi size={13} aria-hidden="true" />
                  Provider
                </span>
                <strong>OpenAI · Anthropic</strong>
                <code>POST /v1/responses</code>
                <p>{passed ? 'Request received' : 'No request sent'}</p>
              </div>

              <div
                className="rp-packet"
                data-visible={s.beat === 1 || s.beat === 2 ? 'true' : undefined}
                data-tone={stopped ? 'deny' : 'quiet'}
                style={{ left: s.beat === 1 ? 186 : 316 }}
                aria-hidden="true"
              >
                request
              </div>

              <div className="rp-foot" data-tone={stopped ? 'deny' : passed ? 'allow' : 'pending'}>
                <span>
                  {stopped ? (
                    <>
                      <X size={14} aria-hidden="true" />
                      {fail === 0 ? 'BudgetExceededError' : 'CircuitOpenError'} · 0 provider calls
                    </>
                  ) : passed ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      Admitted and dispatched · 1 provider call
                    </>
                  ) : (
                    <>
                      <Activity size={14} aria-hidden="true" />
                      Checking the request in-process
                    </>
                  )}
                </span>
                <span className="rp-foot-meta">No extra network hop</span>
              </div>
            </div>
          );
        }}
      </Stage>
    </div>
  );
}

function CompactView({ state, fail }: { state: State; fail: number }) {
  const passed = state.beat >= 7 && state.result === 'allow';
  const stopped = state.result === 'deny';
  return (
    <div className="rp-compact">
      <div className="rp-card rp-client" data-state={state.beat >= 1 ? 'active' : 'idle'}>
        <span className="rp-card-tag">
          <Braces size={12} aria-hidden="true" />
          Your process
        </span>
        <strong>SDK client</strong>
        <code>responses.create</code>
      </div>
      <span className="rp-arrow" aria-hidden="true" data-on={state.beat >= 2 ? 'true' : undefined}>
        ↓
      </span>
      <div className="rp-transport" data-state={state.beat >= 2 ? 'active' : 'idle'}>
        <div className="rp-transport-head">
          <span>Backstop transport</span>
          <Badge tone={stopped ? 'danger' : passed ? 'success' : 'neutral'}>
            {stopped ? 'Rejected' : passed ? 'Dispatched' : 'Checking'}
          </Badge>
        </div>
        <div className="rp-gates">
          {gates.map((gate, index) => {
            const Icon = gate.icon;
            const st =
              state.beat >= 3 + index
                ? index === fail && state.beat >= 6
                  ? 'fail'
                  : 'pass'
                : 'wait';
            return (
              <div className="rp-gate" key={gate.name} data-state={st}>
                <span className="rp-gate-icon">
                  <Icon size={14} aria-hidden="true" />
                </span>
                <span className="rp-gate-body">
                  <strong>{gate.name}</strong>
                  <small>{st === 'wait' ? gate.note : st === 'fail' ? gate.fail : gate.pass}</small>
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <span className="rp-arrow" aria-hidden="true" data-on={passed ? 'true' : undefined}>
        ↓
      </span>
      <div className="rp-card rp-provider" data-state={passed ? 'active' : 'idle'}>
        <span className="rp-card-tag">
          <Wifi size={12} aria-hidden="true" />
          Provider
        </span>
        <strong>OpenAI · Anthropic</strong>
        <p>{passed ? 'Request received' : 'No request sent'}</p>
      </div>
      <div className="rp-foot" data-tone={stopped ? 'deny' : passed ? 'allow' : 'pending'}>
        <span>
          {stopped
            ? fail === 0
              ? 'BudgetExceededError · 0 calls'
              : 'CircuitOpenError · 0 calls'
            : passed
              ? 'Dispatched · 1 provider call'
              : 'Checking in-process'}
        </span>
      </div>
    </div>
  );
}
