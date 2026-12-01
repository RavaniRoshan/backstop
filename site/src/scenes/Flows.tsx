'use client';
import React, {useEffect,useRef,useState} from 'react';
import { ArrowRight, Braces, Check, Fingerprint, ShieldCheck, Wifi, X } from 'lucide-react';
import { gsap } from 'gsap';
import { Badge } from '../vendor/stageshow/controls/Badge';
import { Roll } from '../vendor/stageshow/motion/Roll';

const steps=[['SDK client','Builds the request',Braces],['Backstop','Checks your policy',ShieldCheck],['Provider','Receives admitted calls',Wifi]] as const;
export function Pipeline() {
  const [blocked,setBlocked]=useState(false);
  const [run,setRun]=useState(0);
  const [step,setStep]=useState(3);
  const progress=useRef<HTMLDivElement>(null);
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=root.current;
    if(!el)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      observer.disconnect();
      setRun(n=>n||1);
    },{threshold:.45});
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!run)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){setStep(blocked?2:3);return;}
    setStep(0);
    const timeline=gsap.timeline();
    timeline.fromTo(progress.current,{opacity:0,scaleX:0},{opacity:1,scaleX:blocked?.5:1,duration:blocked?1.1:1.7,ease:'power2.inOut'})
      .call(()=>setStep(1),[],.3).call(()=>setStep(2),[],1);
    if(!blocked)timeline.call(()=>setStep(3),[],1.7);
    return ()=>{timeline.kill();};
  },[run,blocked]);
  function replay(next:boolean){setBlocked(next);setRun(n=>n+1);}
  return <div className="pipeline-demo" ref={root}>
    <div className="demo-toolbar"><span><Fingerprint size={16}/> Request trace</span><div className="segmented" aria-label="Request outcome"><button aria-pressed={!blocked} onClick={()=>replay(false)}>Allowed call</button><button aria-pressed={blocked} onClick={()=>replay(true)}>Budget hit</button></div></div>
    <div className="pipeline-track" aria-hidden="true"><div ref={progress}/></div>
    <div className="pipeline-nodes">{steps.map(([name,hint,Icon],i)=><div className="pipe-node" data-active={step>i} key={name}><Icon size={22}/><strong>{name}</strong><small>{hint}</small>{i<2&&<ArrowRight size={17} className="pipe-arrow" aria-hidden="true"/>}</div>)}</div>
    <div className="pipeline-result" role="status">{blocked&&step===2?<><X size={17}/> BudgetExceededError · 0 provider calls</>:step===3?<><Check size={17}/> Request dispatched</>:<><Fingerprint size={17}/> Checking request</>}</div>
  </div>;
}
export function Budget() {
  const [count,setCount]=useState(1);
  const parent=Math.min(count,2)*250;
  const ready=count<2;
  return <div className="budget-workbench">
    <div className="budget-banner"><div><span>WORKFLOW TOKEN BUDGET</span><div><Roll>{String(parent)}</Roll><small> / 500</small></div></div><Badge tone={ready?'success':'accent'}>{ready?'Accepting requests':'Ceiling reached'}</Badge></div>
    <div className="budget-bar"><i style={{width:parent/5+'%'}}/></div>
    <div className="budget-children">{['research-agent','review-agent'].map((name,i)=><div key={name}><span>{name}</span><strong><Roll>{String(count>i?250:0)}</Roll><small> / 500 tokens</small></strong></div>)}</div>
    <div className="budget-controls"><div role="status">{count===3?'Parent ceiling blocked the next request':ready?'Each request reserves 250 tokens':'Both agents still have individual allowance'}</div><button className="btn btn--primary btn--sm" onClick={()=>setCount(n=>n===3?0:n+1)}>{count===3?'Reset demo':'Send a request'}</button></div>
  </div>;
}