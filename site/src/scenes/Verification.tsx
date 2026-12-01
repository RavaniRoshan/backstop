'use client';
import React from 'react';
import { Check, Terminal } from 'lucide-react';
import { Stage } from '../vendor/stageshow/stage';
import { Window } from '../vendor/stageshow/window';
import { Roll } from '../vendor/stageshow/motion/Roll';
import type { Act } from '../vendor/stageshow/act';

type Run = { call: number };
const complete = { call: 10 };
async function verify(a: Act<Run>) {
  await a.wait(500);
  for (let call = 1; call <= 10; call++) {
    a.put({ call });
    await a.wait(call <= 2 ? 580 : 190);
  }
}
export function Verification({ replay }: { replay: number }) {
  return <Stage<Run> key={replay} width={520} height={286}
    compact={{ below: 460, width: 348, height: 268 }} fill theme="dark" fidelity="realistic"
    className="verification-stage" initial={{ call: 0 }}
    poster={complete} script={verify} play="once" accent="#a98bfa"
    tokens={{'--ss-font':'var(--font-sans)','--ss-mono':'var(--font-mono)','--ss-radius-window':'12px'}}>
    {({ call }) => <Window chrome="terminal" lights="grey" title="backstop / terminal" className="verify-window">
      <div className="verify-command"><span>$</span> backstop verify</div>
      <div className="verify-mode">Offline mode <span>·</span> openai mock transport</div>
      <div className="verify-line"><span>Token budget</span><b>500 tokens</b></div>
      <div className="verify-line"><span>Allowed calls</span><b className="green"><Roll>{String(Math.min(call, 2)).padStart(2, '0')}</Roll></b></div>
      <div className="verify-line"><span>Blocked calls</span><b className="lilac"><Roll>{String(Math.max(0, call - 2)).padStart(2, '0')}</Roll></b></div>
      <div className="verify-meter" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i >= call ? '' : i < 2 ? 'allow' : 'deny'} />)}</div>
      <div className="verify-result" data-done={call === 10}>{call === 10 ? <Check size={16}/> : <Terminal size={16}/>}<span>{call === 10 ? 'VERIFIED' : 'CHECKING'}</span><small>{call === 10 ? 'Enforcement active' : 'Testing request admission'}</small></div>
    </Window>}
  </Stage>;
}