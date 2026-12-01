import type { Metadata } from "next";
import { FeatureBento } from "@/components/site/FeatureBento";
import { PipelineSection } from "@/components/site/PipelineSection";
import { BudgetSection } from "@/components/site/BudgetSection";
import { Faq } from "@/components/site/Faq";
import { Closing } from "@/components/site/Closing";

export const metadata: Metadata = {
  title: "Guardrails",
  description:
    "Token budgets, per-agent isolation, circuit breaking, priority admission, shadow mode, spend ledgers and dollar budgets for OpenAI and Anthropic SDK clients.",
};

const controls = [
  ["Token budgets", "A hard ceiling on total tokens per session or agent."],
  ["Per-agent isolation", "Each wrapped client keeps its own independent budget."],
  ["Hierarchical budgets", "A parent budget caps every child agent in the workflow."],
  ["Circuit breaking", "Trips on repeated provider errors and probes to recover."],
  ["Concurrency control", "Limits parallel in-flight requests inside the process."],
  ["Priority admission", "Queues critical, default and background work in order."],
  ["Retry and backoff", "Exponential backoff with jitter, owned by the guardrail."],
  ["Shadow mode", "Records what a policy would block without enforcing it."],
  ["Spend ledger", "One priced, attributed record per completed request."],
  ["Chargeback export", "A finance-grade CSV grouped by team and feature."],
  ["Runaway detection", "Velocity, drift, retry amplification and context growth."],
  ["Dollar budgets", "A second ceiling in dollars, priced with Decimal."],
];

export default function GuardrailsPage() {
  return (
    <>
      <section className="subhero">
        <div className="shell">
          <h1>Guardrails.</h1>
          <p>
            Control which requests leave your process. Set a token ceiling,
            isolate agents, break a failing circuit, admit critical work first
            and keep a priced record of what was spent.
          </p>
        </div>
      </section>

      <FeatureBento showLink={false} />
      <PipelineSection />
      <BudgetSection />

      <section className="section" id="controls">
        <div className="shell">
          <div className="section-head" data-reveal>
            <div>
              <h2>Twelve checks. One wrap.</h2>
            </div>
            <p>
              The default path is in-process. No proxy, no network hop and no
              change to the call site beyond wrapping the client.
            </p>
          </div>

          <ul className="control-grid" data-reveal>
            {controls.map(([title, description]) => (
              <li key={title}>
                <strong>{title}</strong>
                <span>{description}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Faq />
      <Closing />
    </>
  );
}
