'use client';
import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, ScanLine } from 'lucide-react';
import { Stage } from '../vendor/stageshow/stage';
import type { Act } from '../vendor/stageshow/act';

type Kind = 'openai2' | 'openai3';
type State = { step: number };

const kinds: { id: Kind; label: string; module: string }[] = [
  { id: 'openai2', label: 'openai 2.x', module: 'httpx' },
  { id: 'openai3', label: 'openai 3.x', module: 'httpx2' },
];

function build(module: string) {
  return [
    { tag: 'import', text: 'from openai import OpenAI', tone: 'quiet' },
    { tag: 'detect', text: `httpx module found in the SDK · ${module}`, tone: 'accent' },
    { tag: 'build', text: `BackstopTransport(base=${module}.HTTPTransport)`, tone: 'accent' },
    { tag: 'attach', text: 'budget 50,000 · circuit closed · concurrency 4', tone: 'quiet' },
    { tag: 'detach', text: 'client.max_retries = 0', tone: 'quiet' },
  ];
}

function replay(stepCount: number) {
  return async function play(a: Act<State>) {
    await a.wait(380);
    for (let step = 1; step <= stepCount; step++) {
      a.put({ step });
      await a.wait(step === 2 ? 780 : 540);
    }
  };
}

export function TransportDetect() {
  const [kind, setKind] = useState<Kind>('openai2');
  const [run, setRun] = useState(0);
  const module = kinds.find((k) => k.id === kind)!.module;
  const lines = useMemo(() => build(module), [module]);
  const play = useMemo(() => replay(lines.length), [lines.length]);

  return (
    <div className="transport-detect">
      <div className="td-toolbar">
        <span className="td-title">
          <ScanLine size={13} aria-hidden="true" />
          Transport build
        </span>
        <div className="td-seg" role="group" aria-label="SDK major">
          {kinds.map((k) => (
            <button
              type="button"
              key={k.id}
              aria-pressed={kind === k.id}
              onClick={() => {
                setKind(k.id);
                setRun((n) => n + 1);
              }}
            >
              {k.label}
            </button>
          ))}
        </div>
        <button className="td-replay" type="button" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw size={12} aria-hidden="true" />
          Replay
        </button>
      </div>

      <Stage<State>
        key={`${kind}-${run}`}
        width={560}
        height={300}
        compact={{ below: 480, width: 340, height: 300 }}
        className="feature-stage td-stage"
        initial={{ step: 0 }}
        poster={{ step: lines.length }}
        script={play}
        play="once"
        accent="var(--violet)"
        tokens={{ '--ss-radius-md': '8px' }}
      >
        {(s) => (
          <div className="td-canvas">
            <div className="td-module">
              <span>detected module</span>
              <code>{module}</code>
              <span className="td-module-state" data-on={s.step >= 2 ? 'true' : undefined}>
                {s.step >= 2 ? 'bound' : 'scanning'}
              </span>
            </div>

            <div className="td-log">
              {lines.map((line, index) => (
                <div
                  className="td-line"
                  key={line.tag}
                  data-on={s.step > index ? 'true' : undefined}
                  data-tone={line.tone}
                >
                  <span className="td-tag">{line.tag}</span>
                  <code>{line.text}</code>
                  <span className="td-tick" aria-hidden="true">
                    <Check size={11} />
                  </span>
                </div>
              ))}
            </div>

            <div className="td-result" data-on={s.step >= lines.length ? 'true' : undefined}>
              <span>
                <Check size={13} aria-hidden="true" />
                Transport replaced · call site unchanged
              </span>
              <span className="td-result-meta">{module} · retries owned by the guardrail</span>
            </div>
          </div>
        )}
      </Stage>
    </div>
  );
}
