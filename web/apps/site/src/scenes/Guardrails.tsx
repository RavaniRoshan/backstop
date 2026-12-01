'use client';
import React from 'react';
import { Activity, CircleCheck, CirclePause, GitBranch, Terminal } from 'lucide-react';
import { Stage } from '../vendor/stageshow/stage';
import { Row } from '../vendor/stageshow/parts/Row';
import { Badge } from '../vendor/stageshow/controls/Badge';
import { Roll } from '../vendor/stageshow/motion/Roll';
import type { Act } from '../vendor/stageshow/act';

type State = { beat: number };
export type Kind = 'isolation' | 'breaker' | 'queue' | 'shadow';
async function flow(a: Act<State>) {
  await a.wait(550);
  a.put({ beat: 1 });
  await a.wait(820);
  a.put({ beat: 2 });
  await a.wait(820);
  a.put({ beat: 3 });
}
function Isolation({ beat }: State) {
  const values = [[50,15], [75,25], [100,35], [100,45]][beat];
  return <div className="isolation-card">
    <div className="mini-heading"><GitBranch size={15}/> Agent sessions <span>Tokens used</span></div>
    {['research-agent','review-agent'].map((name,i) => <div key={name} className="agent-line">
      <Row pad={0} title={<span className="agent-name">{name}</span>} meta={<span><Roll>{String(values[i])+'%'}</Roll></span>}/>
      <div className="progress-track"><i className={i ? 'secondary-meter' : ''} style={{width: values[i]+'%'}}/></div>
    </div>)}
    <div className="mini-status"><Badge tone="accent">{beat >= 2 ? 'Research capped' : 'Within budget'}</Badge><span>Review continues</span></div>
  </div>;
}
function Breaker({ beat }: State) {
  const labels=['Closed', 'Tracking errors', 'Open', 'Half-open'];
  const details=['Admitting traffic','Provider failures recorded','Requests paused locally','Waiting for a probe'];
  return <div className="break-view">
    <div className="wave-head"><Activity size={16}/><span>Provider health</span><Badge tone={beat === 2 ? 'warning' : 'neutral'}>{labels[beat]}</Badge></div>
    <div className="wave-grid"><svg viewBox="0 0 360 63" preserveAspectRatio="none" role="img" aria-label={details[beat]}>
      <path d="M0 43H28l4-5 5 10 6-33 6 40 6-12h27l5-5 5 8 6-28 6 37 7-12h34l5-6 5 10 6-35 5 42 7-11h26l5-4 5 8 6-31 6 38 6-11h17" stroke="currentColor" fill="none" strokeWidth="2.2" vectorEffect="non-scaling-stroke"/>
      <path d={beat === 0 ? 'M247 43h21l7-10 6 18 5-8h74' : beat === 3 ? 'M247 43h47l7-9 5 15 6-6h48' : 'M247 43h113'} className="wave-tail" fill="none" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
    </svg></div><div className="wave-foot"><span>{details[beat]}</span><span>Now</span></div>
  </div>;
}
function Queue({ beat }: State) {
  return <div className="queue-view"><div className="mini-heading"><Terminal size={15}/>Admission queue</div><div className="queue-rows" data-beat={beat}>
    <div className="ticket normal"><Row pad={0} title="default" meta={beat >= 2 ? 'Waiting' : 'Next'}/></div>
    <div className="ticket low"><Row pad={0} title="background" meta="Waiting"/></div>
    <div className="ticket urgent"><Row pad={0} title="critical" meta={beat === 3 ? 'Admitted' : 'Next'}/></div>
  </div></div>;
}
function Shadow({ beat }: State) {
  const checked=beat >= 2;
  return <div className="shadow-view"><div className="mini-heading"><Activity size={15}/>Policy observation <Badge tone="neutral">Shadow</Badge></div>
    <Row pad={0} className="shadow-row" lead={<CirclePause size={18}/>} title="Budget decision" meta={<span>{checked ? 'Would block' : 'Evaluating'}</span>}/>
    <Row pad={0} className="shadow-row" lead={<CircleCheck size={18}/>} title="Request outcome" meta={<span>{beat === 3 ? 'Allowed' : 'Pending'}</span>}/>
  </div>;
}
export function Guardrail({kind,replay}:{ kind:Kind; replay:number }) {
  const body={isolation:Isolation,breaker:Breaker,queue:Queue,shadow:Shadow}[kind];
  const end=kind==='breaker'?2:3;
  async function breakerFlow(a:Act<State>) {
    await a.wait(350); a.put({beat:1}); await a.wait(900); a.put({beat:2});
    if (replay) {await a.wait(1800);a.put({beat:3});await a.wait(1100);a.put({beat:0});}
  }
  // A reference change restarts Stage playback. A new rehearsal is triggered only by its button.
  const script=React.useMemo(()=>kind==='breaker'?breakerFlow:flow,[kind,replay]);
  return <Stage<State> key={replay} width={395} height={166} compact={{below:355,width:320,height:166}}
    className={'feature-stage '+kind+'-stage'} initial={{beat:0}} poster={{beat:end}} play="once" fill
    fidelity="realistic" accent="#6c35f5" script={script}
    tokens={{'--ss-font':'var(--font-sans)','--ss-mono':'var(--font-mono)','--ss-radius-md':'6px','--ss-radius-lg':'8px','--ss-radius-window':'10px'}}>
    {s=>body(s)}
  </Stage>;
}