'use client';
import React from 'react';
import { Gauge, TriangleAlert } from 'lucide-react';
import { Roll } from '../vendor/stageshow/motion/Roll';
import { Stage } from '../vendor/stageshow/stage';
import type { Act } from '../vendor/stageshow/act';

type State = { beat: number };

const FLOOR = 5;
const P99 = 0.1318;
const P50_94 = 0.0972;
const P50_4K = 0.1012;
const P99_4K = 0.1105;

async function measure(a: Act<State>) {
  await a.wait(420);
  a.put({ beat: 1 });
  await a.wait(900);
  a.put({ beat: 2 });
}

const fill = (P99 / FLOOR) * 100;

export function LatencyBudget() {
  return (
    <Stage<State>
      width={520}
      height={224}
      compact={{ below: 430, width: 320, height: 262 }}
      className="feature-stage lb-stage"
      initial={{ beat: 0 }}
      poster={{ beat: 2 }}
      script={measure}
      play="once"
      accent="var(--violet)"
      tokens={{ '--ss-radius-md': '8px' }}
    >
      {(s) => (
        <div className="lb-canvas">
          <div className="lb-head">
            <span>
              <Gauge size={13} aria-hidden="true" />
              p99 control path
            </span>
            <span className="lb-head-badge" data-on={s.beat >= 1 ? 'true' : undefined}>
              {s.beat >= 1 ? <Roll>{fill.toFixed(1) + '% of the floor'}</Roll> : 'measuring'}
            </span>
          </div>

          <div className="lb-ruler" data-on={s.beat >= 1 ? 'true' : undefined}>
            <div className="lb-track" aria-hidden="true">
              <i style={{ width: s.beat >= 1 ? fill + '%' : '0%' }} />
            </div>
            <div className="lb-ticks" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((tick) => (
                <span key={tick}>{tick} ms</span>
              ))}
            </div>
            <p className="lb-floor">
              <TriangleAlert size={11} aria-hidden="true" />
              <code>backstop benchmark</code> fails past 5 ms p99
            </p>
          </div>

          <div className="lb-cases">
            <div className="lb-case">
              <span>94 B payload</span>
              <strong>
                <Roll>{s.beat >= 1 ? P50_94.toFixed(4) : '0.0000'}</Roll>
                <small>ms p50</small>
              </strong>
              <em>
                <Roll>{s.beat >= 1 ? P99.toFixed(4) : '0.0000'}</Roll> ms p99
              </em>
            </div>
            <div className="lb-case">
              <span>4 KB payload</span>
              <strong>
                <Roll>{s.beat >= 1 ? P50_4K.toFixed(4) : '0.0000'}</Roll>
                <small>ms p50</small>
              </strong>
              <em>
                <Roll>{s.beat >= 1 ? P99_4K.toFixed(4) : '0.0000'}</Roll> ms p99
              </em>
            </div>
          </div>

          <div className="lb-foot" data-on={s.beat >= 2 ? 'true' : undefined}>
            <span>2,000 requests per case</span>
            <span>98% headroom to the failing threshold</span>
          </div>
        </div>
      )}
    </Stage>
  );
}
