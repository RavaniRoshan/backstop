'use client';
import React, { useState } from 'react';
import { Activity, Shield, CircleDollarSign, Gauge, Layers, Terminal } from 'lucide-react';
import { Roll } from '../vendor/stageshow/motion/Roll';

const trafficHistory=[4,5,5,7,8,7,11,10,13,15,13,14,17,16,21,18,17,21,28,23,27,25,37,42,39,34,45,46,42,35,46,50,42,54,44,52];
const blockHistory=[0,0,0,0,0,1,0,0,1,0,0,0,1,1,0,1,0,2,2,1,2,2,2,3,2,3,4,7,5,5,6,5,3,9,6,8];
const sessions=[
  {name:'research-agent',spent:10000,cap:10000,blocked:8,status:'Budget reached'},
  {name:'review-agent',spent:4600,cap:12000,blocked:0,status:'Active'},
  {name:'support-agent',spent:3200,cap:8000,blocked:0,status:'Active'}
];
const fmt=(n:number)=>n.toLocaleString('en-US');
const panels=['Overview','Sessions','Events'] as const;
type Panel=typeof panels[number];
const x=(i:number)=>i*600/11;
const y=(n:number)=>136-n*2.7;
export function Runtime({full=false}:{full?:boolean}) {
  const [panel,setPanel]=useState<Panel>('Overview');
  const [windowSize,setWindow]=useState('5m');
  const [filter,setFilter]=useState('all');
  const [index,setIndex]=useState(11);
  const windowMinutes=Number(windowSize.slice(0,-1));
  const density=windowMinutes===1?1:windowMinutes===5?2:3;
  const bucket=(history:number[],average:boolean)=>Array.from({length:12},(_,i)=>{
    const start=history.length-12*density+i*density;
    const sum=history.slice(start,start+density).reduce((total,n)=>total+n,0);
    return average?Math.round(sum/density):sum;
  });
  const traffic=bucket(trafficHistory,true);
  const blocked=bucket(blockHistory,false);
  const pointPath=(values:number[])=>values.map((n,i)=>(i===0?'M':'L')+x(i)+' '+y(n*.87)).join(' ');
  const events=[['12:04:59','research-agent','Deny','Token budget reached'],['12:04:56','review-agent','Allow','Budget reserved'],['12:04:53','support-agent','Allow','Budget reserved'],['12:04:49','research-agent','Deny','Token budget reached']];
  function select(p:Panel){setPanel(p);setFilter('all');}
  return <div className={'runtime-ui'+(full?' runtime-full':'')}>
    <div className="runtime-top"><Terminal size={15}/><strong>Backstop Runtime</strong><span className="runtime-sim">Synthetic traffic</span></div>
    <div className="runtime-layout">
      <aside className="runtime-side" aria-label="Dashboard views">{panels.map((p,i)=>{
        const Icon=[Activity,Layers,Shield][i];
        return <button type="button" key={p} onClick={()=>select(p)} aria-pressed={panel===p}><Icon size={15}/>{p}</button>;
      })}</aside>
      <div className="runtime-main">
        <div className="runtime-heading"><div><span>WORKLOAD / DEMO</span><h3>{panel}</h3></div>{panel==='Overview'?<label>Window <select value={windowSize} onChange={e=>{setWindow(e.target.value);setIndex(11);}}><option>1m</option><option>5m</option><option>15m</option></select></label>:panel==='Events'?<label>Decision <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All</option><option>Deny</option><option>Allow</option></select></label>:null}</div>
        {panel==='Overview'&&<>
          <div className="runtime-metrics">{[[Gauge,'Budget remaining',fmt(12200),'tokens'],[CircleDollarSign,'Token spend',fmt(17800),'tokens'],[Shield,'Blocked in window',String(blocked.reduce((n,v)=>n+v,0)),'']].map(([I,k,v,unit])=>{
            const Icon=I as typeof Gauge;
            return <div key={String(k)}><span><Icon size={14}/>{String(k)}</span><strong><Roll>{String(v)}</Roll>{unit&&<small>{String(unit)}</small>}</strong></div>;
          })}</div>
          <div className="runtime-chart" key={windowSize}><div className="chart-info"><strong>Request throughput</strong><span><b>{traffic[index]}</b> req/s · <b>{blocked[index]}</b> blocked</span></div>
          <svg viewBox="0 0 600 144" preserveAspectRatio="none" aria-hidden="true">
            {[30,66,102,136].map(y=><path key={y} d={'M0 '+y+'H600'} className="chart-rule"/>)}
            <path d={pointPath(traffic)+' L600 136 H0 Z'} className="chart-area"/>
            <path d={pointPath(traffic)} className="chart-line"/>
            <path d={pointPath(blocked)} className="chart-blocked"/>
            <path d={'M'+x(index)+' 0V144'} className="chart-cursor"/>
          </svg><label className="chart-control"><span>{windowMinutes}m ago</span><input aria-label="Inspect request sample" type="range" min="0" max="11" value={index} onChange={event=>setIndex(Number(event.target.value))}/><span>Now</span></label></div>
        </>}
        {panel==='Sessions'&&<div className="runtime-table"><table><thead><tr><th>Session</th><th>Tokens used</th><th>Blocked</th><th>State</th></tr></thead><tbody>{sessions.map(s=><tr key={s.name}><td>{s.name}</td><td>{fmt(s.spent)} / {fmt(s.cap)}</td><td>{s.blocked}</td><td><span className={s.blocked?'state-deny':'state-allow'}>{s.status}</span></td></tr>)}</tbody></table></div>}
        {panel==='Events'&&<div className="runtime-table"><table><thead><tr><th>Time</th><th>Session</th><th>Decision</th><th>Reason</th></tr></thead><tbody>{events.filter(e=>filter==='all'||filter===e[2]).map(e=><tr key={e[0]}>{e.map((v,i)=><td key={i}>{i===2?<span className={v==='Allow'?'state-allow':'state-deny'}>{v}</span>:v}</td>)}</tr>)}</tbody></table></div>}
      </div>
    </div>
    <div className="runtime-bottom"><span>Example workspace</span><span>Circuit closed</span></div>
  </div>;
}