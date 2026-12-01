'use client';
import React from 'react';
import { Activity, CloudOff, KeyRound, Lock, ShieldCheck, Slash, Terminal } from 'lucide-react';
import { Badge } from '../vendor/stageshow/controls/Badge';
import { Stage } from '../vendor/stageshow/stage';
import type { Act } from '../vendor/stageshow/act';

type State = { beat: number };

async function boundary(a: Act<State>) {
  await a.wait(500);
  a.put({ beat: 1 });
  await a.wait(760);
  a.put({ beat: 2 });
  await a.wait(760);
  a.put({ beat: 3 });
  await a.wait(900);
  a.put({ beat: 4 });
}

const checks = ['Budget', 'Circuit', 'Admission'];

export function ProcessBoundary() {
  return (
    <Stage<State>
      width={440}
      height={392}
      compact={{ below: 380, width: 320, height: 380 }}
      className="feature-stage pb-stage"
      initial={{ beat: 0 }}
      poster={{ beat: 4 }}
      script={boundary}
      play="once"
      accent="var(--violet)"
      tokens={{ '--ss-radius-md': '8px', '--ss-radius-lg': '10px' }}
    >
      {(s) => (
        <div className="pb-canvas">
          <div className="pb-head">
            <span>
              <Terminal size={13} aria-hidden="true" />
              Enforcement boundary
            </span>
            <Badge tone="success">In-process</Badge>
          </div>

          <div className="pb-gateway" data-open={s.beat >= 2 ? 'true' : undefined}>
            <CloudOff size={13} aria-hidden="true" />
            <span>Gateway · proxy · control plane</span>
            <Slash size={13} aria-hidden="true" className="pb-gateway-slash" />
          </div>

          <div className="pb-process" data-active={s.beat >= 1 ? 'true' : undefined}>
            <span className="pb-process-tag">your python process</span>

            <div className="pb-key" data-on={s.beat >= 2 ? 'true' : undefined}>
              <Lock size={12} aria-hidden="true" />
              <code>OPENAI_API_KEY</code>
              <span>never copied</span>
            </div>

            <div className="pb-flow">
              <div className="pb-node" data-on={s.beat >= 1 ? 'true' : undefined}>
                <strong>client</strong>
                <small>you construct it</small>
              </div>
              <span className="pb-wire" aria-hidden="true" data-on={s.beat >= 2 ? 'true' : undefined} />
              <div className="pb-node pb-node--accent" data-on={s.beat >= 2 ? 'true' : undefined}>
                <strong>backstop</strong>
                <small>wraps the transport</small>
              </div>
              <span className="pb-wire" aria-hidden="true" data-on={s.beat >= 3 ? 'true' : undefined} />
              <div className="pb-egress" data-on={s.beat >= 3 ? 'true' : undefined}>
                <ShieldCheck size={14} aria-hidden="true" />
                egress
              </div>
            </div>

            <div className="pb-checks">
              {checks.map((name, index) => (
                <span key={name} data-on={s.beat >= 3 + (index === 2 ? 0 : 0) ? 'true' : undefined}>
                  <i aria-hidden="true" />
                  {name}
                </span>
              ))}
              <em>checked before dispatch</em>
            </div>
          </div>

          <div className="pb-hop" aria-hidden="true" data-on={s.beat >= 3 ? 'true' : undefined}>
            <span className="pb-hop-line" />
            <span className="pb-hop-label">one HTTPS call</span>
          </div>

          <div className="pb-provider" data-on={s.beat >= 4 ? 'true' : undefined}>
            <span>
              <Activity size={12} aria-hidden="true" />
              provider
            </span>
            <strong>OpenAI · Anthropic</strong>
            <small>{s.beat >= 4 ? 'receives admitted calls only' : 'nothing yet'}</small>
          </div>

          <div className="pb-foot">
            <span data-tone={s.beat >= 2 ? 'ok' : 'idle'}>
              <KeyRound size={12} aria-hidden="true" />
              {s.beat >= 2 ? 'Key stays in your process' : 'Reading configuration'}
            </span>
            <span data-tone={s.beat >= 4 ? 'ok' : 'idle'}>
              {s.beat >= 4 ? 'Dispatched' : 'Standing by'}
            </span>
          </div>
        </div>
      )}
    </Stage>
  );
}
