import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";

export const metadata: Metadata = {
  title: "Concurrency",
  description:
    "Priority admission at the concurrency limit: critical, default and background tickets queue rather than shed, with starvation release and a hard queue timeout.",
};

const priorities = [
  {
    name: "critical",
    tickets: 2,
    wait: "0.04 s",
    order: "First",
    detail: "Interactive turns and anything a person is waiting on.",
  },
  {
    name: "default",
    tickets: 5,
    wait: "0.31 s",
    order: "Third",
    detail: "Ordinary background work when no ticket has aged past the starvation window.",
  },
  {
    name: "background",
    tickets: 9,
    wait: "0.87 s",
    order: "Fourth",
    detail: "Batch and indexing work. Ages into the released slot rather than waiting forever.",
  },
];

export default function ConcurrencyPage() {
  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Concurrency"
        lede="When the adaptive concurrency limit is reached, requests wait in a priority queue instead of being shed. Nothing is cancelled or discarded on the way in."
      >
        <span className="app-chip">AIMD limit</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <section className="app-kpis" aria-label="Admission snapshot">
        <article className="app-kpi">
          <p>Concurrency limit</p>
          <strong>4</strong>
          <span>Adaptive, not fixed</span>
        </article>
        <article className="app-kpi">
          <p>In flight</p>
          <strong>4</strong>
          <span>At the ceiling</span>
        </article>
        <article className="app-kpi app-kpi--warning">
          <p>Waiting</p>
          <strong>16</strong>
          <span>Queued by priority</span>
        </article>
        <article className="app-kpi">
          <p>p95 queue wait</p>
          <strong>0.42 s</strong>
          <span>Under the 1 s alert</span>
        </article>
      </section>

      <section className="app-panel" aria-labelledby="queue-title">
        <header className="app-panel-head">
          <h2 id="queue-title">Queue by priority</h2>
          <span>Selection order, not arrival order</span>
        </header>
        <div className="app-table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Priority</th>
                <th scope="col">Waiting</th>
                <th scope="col">Oldest wait</th>
                <th scope="col">Selected</th>
                <th scope="col">Typical work</th>
              </tr>
            </thead>
            <tbody>
              {priorities.map((row) => (
                <tr key={row.name}>
                  <td className="mono">{row.name}</td>
                  <td className="num">{row.tickets}</td>
                  <td className="num">{row.wait}</td>
                  <td>{row.order}</td>
                  <td>{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          There is no <code>normal</code> priority. A ticket that has waited at
          least <code>starvation_after_seconds</code> (default <code>1.0</code>)
          is released ahead of fresh <code>default</code> and{" "}
          <code>background</code> tickets, so a starved background job cannot be
          held off indefinitely by a stream of critical ones.
        </p>
      </section>

      <section className="app-panel" aria-labelledby="gate-title">
        <header className="app-panel-head">
          <h2 id="gate-title">Admission order</h2>
          <span>src/backstop/admission.py</span>
        </header>
        <ol className="app-flow">
          <li>
            <span>01</span>
            <div>
              <strong>Free slot</strong>
              <p>
                If the AIMD limit has capacity, the request goes straight
                through. Nothing is queued when the gate is open.
              </p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>Critical first</strong>
              <p>
                At the ceiling, waiting <code>critical</code> tickets are
                selected ahead of everything else.
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>Aged ticket release</strong>
              <p>
                The oldest ticket past the starvation window is admitted next,
                whatever its priority. This is the anti-starvation rule.
              </p>
            </div>
          </li>
          <li>
            <span>04</span>
            <div>
              <strong>Default, then background</strong>
              <p>
                Remaining slots drain in that order. A request that exceeds{" "}
                <code>queue_timeout</code> fails with an error instead of
                waiting silently.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <p className="app-note">
        <strong>Simulated snapshot.</strong> Counts, waits and the limit above
        are fixture values chosen to show the shape of the gate. In a live
        process they come from <code>backstop_concurrency_active</code>,{" "}
        <code>backstop_concurrency_limit</code>,{" "}
        <code>backstop_queue_depth</code> and{" "}
        <code>backstop_queue_wait_seconds</code>.
      </p>
    </div>
  );
}
