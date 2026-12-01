import type { Metadata } from "next";
import { Runtime } from "@/src/scenes/Runtime";
import { Faq } from "@/components/site/Faq";
import { Closing } from "@/components/site/Closing";

export const metadata: Metadata = {
  title: "Runtime dashboard",
  description:
    "Explore token spend, request outcomes and per-agent enforcement with simulated traffic. No keys, no network and no exporter.",
};

export default function RuntimePage() {
  return (
    <>
      <section className="subhero">
        <div className="shell">
          <h1>Runtime dashboard.</h1>
          <p>
            Explore token spend, request outcomes and per-agent enforcement with
            a synthetic workload. The same view runs against a real process with
            <code> backstop dashboard</code>.
          </p>
        </div>
      </section>

      <section className="runtime-page">
        <div className="shell">
          <div className="runtime-shell">
            <Runtime full />
          </div>
          <div className="runtime-note">
            <span>
              <i aria-hidden="true" />
              Synthetic traffic
            </span>
            <span>No keys · no network</span>
            <span>Zero outbound requests from the page</span>
          </div>

          <div className="runtime-facts" data-reveal>
            <div>
              <strong>Runs in the process</strong>
              <p>
                Budgets, burn rate, AIMD concurrency, breaker state and
                enforcement events come from the live session state.
              </p>
            </div>
            <div>
              <strong>Nothing to install</strong>
              <p>
                No Prometheus and no exporter. The page makes zero outbound
                requests and stores nothing.
              </p>
            </div>
            <div>
              <strong>A view, not a system</strong>
              <p>
                It reads a bounded in-memory ring and an audit tail. Export to
                your own stack for retention and alerting.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Faq />
      <Closing />
    </>
  );
}
