'use client';
import React from 'react';
import { Runtime } from './Runtime';
const repo='https://github.com/RavaniRoshan/backstop/blob/main/';
export function Visibility({view}:{view:'dashboard'|'ledger'}) {
  const dashboard=view==='dashboard';
  return <div className="visibility-panel" key={view}>
    <div className="visibility-head"><span>{dashboard?'Runtime dashboard':'Spend by team and feature'}</span><small>{dashboard?'Interactive preview':'Offline demo'}</small></div>
    {dashboard ? <Runtime/>
    : <div className="ledger-preview"><div className="ledger-command">$ backstop ledger demo</div><table><caption>Selected rows from the synthetic workload</caption><thead><tr><th>Team</th><th>Feature</th><th>Calls</th><th>USD</th></tr></thead><tbody>
      <tr><td>payments</td><td>checkout-v2</td><td>388</td><td>26.21</td></tr>
      <tr><td>payments</td><td>refunds</td><td>96</td><td>3.40</td></tr>
      <tr><td>support</td><td>triage</td><td>240</td><td>1.76</td></tr>
      <tr><td>search</td><td>query-rewrite</td><td>1,140</td><td>1.65</td></tr>
    </tbody></table></div>}
    <div className="visibility-foot"><code>{dashboard?'Simulated workload':'backstop ledger demo'}</code><a href={repo+(dashboard?'docs/dashboard.md':'docs/ledger.md')}>Read guide</a></div>
  </div>;
}