import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { StatusPill } from "@/components/app/StatusPill";
import { simulatedTelemetry } from "@/lib/telemetry";

export const metadata: Metadata = {
  title: "Policies",
  description:
    "Simulated policy list: enforced and shadow budgets, concurrency limits and circuit thresholds.",
};

export default function PoliciesPage() {
  const policies = simulatedTelemetry.policies();
  const enforced = policies.filter((policy) => policy.mode === "enforce").length;
  const shadow = policies.length - enforced;

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Control"
        title="Policies"
        lede="Each policy names the limit Backstop checks before dispatch. Shadow policies record what they would block without stopping the call."
      >
        <span className="app-chip">{enforced} enforced</span>
        <span className="app-chip">{shadow} shadow</span>
      </PageHead>

      <section className="app-panel" aria-labelledby="policy-list-title">
        <header className="app-panel-head">
          <h2 id="policy-list-title">Attached policies</h2>
          <span>Simulated</span>
        </header>
        <div className="app-table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th scope="col">Policy</th>
                <th scope="col">Mode</th>
                <th scope="col">Limit</th>
                <th scope="col">Purpose</th>
              </tr>
            </thead>
            <tbody>
              {policies.map((policy) => (
                <tr key={policy.id}>
                  <td>
                    <strong className="mono">{policy.name}</strong>
                  </td>
                  <td>
                    <StatusPill status={policy.mode} />
                  </td>
                  <td className="mono">{policy.budget}</td>
                  <td className="app-cell-note">{policy.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="app-panel-note">
          A shadow policy never rejects a request. It exists to preview the
          effect of a ceiling before enforcement is enabled.
        </p>
      </section>

      <div className="app-grid app-grid--even">
        <section className="app-panel" aria-labelledby="enforce-title">
          <header className="app-panel-head">
            <h2 id="enforce-title">What enforcement means</h2>
          </header>
          <ul className="app-flow">
            <li>
              <span>01</span>
              <div>
                <strong>Check before dispatch</strong>
                <p>
                  The wrapped client compares the request with the remaining
                  budget and the active concurrency limit.
                </p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Reject with a typed error</strong>
                <p>
                  A call that does not fit raises BudgetExceededError. The
                  provider is never contacted.
                </p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Record the decision</strong>
                <p>
                  The event is attributed to the policy and the wrapped client
                  that produced it.
                </p>
              </div>
            </li>
          </ul>
        </section>

        <section className="app-panel" aria-labelledby="shadow-title">
          <header className="app-panel-head">
            <h2 id="shadow-title">What shadow mode means</h2>
          </header>
          <ul className="app-flow">
            <li>
              <span>01</span>
              <div>
                <strong>Evaluate the policy</strong>
                <p>
                  The same budget arithmetic runs, including dollar ceilings when
                  one is configured.
                </p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Allow the call</strong>
                <p>
                  The workload continues. Shadow mode observes; it does not
                  enforce.
                </p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Record a would-block</strong>
                <p>
                  The ledger keeps the decision so a ceiling can be tuned before
                  it is enabled.
                </p>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
