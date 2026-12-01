'use client';
import React, { useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { Stage } from '../vendor/stageshow/stage';
import type { Act } from '../vendor/stageshow/act';

type State = { beat: number };

function makeScript(total: number) {
  return async function play(a: Act<State>) {
    await a.wait(500);
    for (let i = 1; i <= total; i++) {
      a.put({ beat: i });
      await a.wait(i === total ? 400 : 980);
    }
  };
}

export function Rehearsal({ label, steps }: { label: string; steps: string[] }) {
  const [run, setRun] = useState(0);
  const total = steps.length;
  const play = useMemo(() => makeScript(total), [total]);

  return (
    <aside className="rehearsal">
      <div className="rh-toolbar">
        <span className="rh-label">
          <i aria-hidden="true" />
          {label}
        </span>
        <button className="rh-replay" type="button" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw size={12} aria-hidden="true" />
          Replay
        </button>
      </div>

      <Stage<State>
        key={run}
        width={520}
        height={396}
        compact={{ below: 900, width: 320, height: 476 }}
        className="feature-stage rh-stage"
        initial={{ beat: 0 }}
        poster={{ beat: total }}
        script={play}
        play="once"
        accent="var(--violet)"
        tokens={{ '--ss-radius-md': '8px', '--ss-radius-lg': '10px' }}
      >
        {(s) => {
          const beat = Math.min(s.beat, total);
          return (
            <div className="rh-canvas">
              <div className="rh-head">
                <span>Runtime sequence</span>
                <span className="rh-count">
                  {String(Math.min(beat + 1, total)).padStart(2, '0')}
                  <em>/</em>
                  {String(total).padStart(2, '0')}
                </span>
              </div>
              <ol className="rh-list" aria-label={label}>
                <span className="rh-spine" aria-hidden="true">
                  <i style={{ height: `${(beat / total) * 100}%` }} />
                </span>
                {steps.map((step, index) => {
                  const state = index < beat ? 'done' : index === beat ? 'active' : 'wait';
                  return (
                    <li key={step} data-state={state}>
                      <span className="rh-marker" aria-hidden="true">
                        {state === 'done' ? <Check size={11} strokeWidth={3} /> : String(index + 1).padStart(2, '0')}
                      </span>
                      <p>{step}</p>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        }}
      </Stage>
    </aside>
  );
}
