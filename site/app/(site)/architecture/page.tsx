import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/site/ButtonLink";
import { CodeBlock } from "@/components/site/CodeBlock";
import { PageHero } from "@/components/site/PageHero";

export const metadata: Metadata = {
  title: "Architecture",
  description:
    "The Backstop request path: a wrapped SDK client, a replaced transport, guardrail checks before dispatch, owned retries, local budget state and an optional Redis tier.",
};

const config = `from backstop import BackstopConfig

config = BackstopConfig(
    initial_concurrency=4,
    starvation_after_seconds=1.0,
    queue_timeout=10.0,
)`;

const stages = [
  {
    title: "The SDK client",
    body: "Your code constructs OpenAI or Anthropic as usual and calls the method it already calls. Nothing in the call site changes.",
  },
  {
    title: "The replaced transport",
    body: "Backstop wraps the client, detects the HTTP module the SDK imported and installs a transport built from the same module. No monkey-patching and no import hooks.",
  },
  {
    title: "The guardrail decision",
    body: "Budget, circuit state, concurrency and priority are checked before dispatch. A rejected request raises an error and never leaves the process.",
  },
  {
    title: "The provider call",
    body: "An admitted request goes to the provider through the same client. Backstop owns retries so a failing attempt is visible to the circuit.",
  },
];

export default function ArchitecturePage() {
  return (
    <>
      <PageHero
        eyebrow="Architecture"
        title="One process, one request path."
        lede="Backstop sits between the provider SDK and its HTTP transport. The whole enforcement decision happens in memory, before a request is dispatched."
      >
        <ButtonLink href="/docs/architecture/">Read the reference</ButtonLink>
        <ButtonLink variant="ghost" href="/benchmarks/">
          See the overhead
        </ButtonLink>
      </PageHero>

      <section className="page-section page-section--flush">
        <div className="shell">
          <p className="page-eyebrow">Request path</p>
          <div className="doc-flow" aria-label="Request path" data-reveal>
            <span>SDK client</span>
            <i aria-hidden="true">→</i>
            <span>Backstop transport</span>
            <i aria-hidden="true">→</i>
            <span>Provider</span>
          </div>
          <p className="page-cross">
            Every check runs between the client and the provider. A rejected
            request never leaves the process.
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="shell product-body">
          <div className="product-steps-col">
            <p className="page-eyebrow">The path</p>
            <h2>Every request takes the same four stages.</h2>
            <ol className="product-steps" data-reveal>
              {stages.map((stage, index) => (
                <li key={stage.title}>
                  <span className="product-step-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{stage.title}</h3>
                    <p>{stage.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <aside className="product-aside">
            <div className="product-panel" data-reveal>
              <p className="product-panel-label">Concurrency configuration</p>
              <CodeBlock code={config} label="Python" />
            </div>
            <div className="product-panel" data-reveal>
              <p className="product-panel-label product-panel-label--note">
                The transport is rebuilt per wrapped client. Two clients in one
                process keep separate budgets and separate circuit state.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="section-head" data-reveal>
            <h2>State and retries.</h2>
            <p>
              Where the guardrail keeps its numbers, and why it takes retries
              away from the SDK.
            </p>
          </div>
          <div className="doc-table" data-reveal>
            <table>
              <thead>
                <tr>
                  <th>Concern</th>
                  <th>Where it lives</th>
                  <th>Behavior</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Budget</td>
                  <td>Local session state</td>
                  <td>Per wrapped client, optional Redis for shared budgets</td>
                </tr>
                <tr>
                  <td>Retries</td>
                  <td>Backstop transport</td>
                  <td>
                    <code>max_retries=0</code> on the client; backoff and jitter
                    inside the guardrail
                  </td>
                </tr>
                <tr>
                  <td>Circuit</td>
                  <td>Transport instance</td>
                  <td>Closed, open and half-open driven by provider health</td>
                </tr>
                <tr>
                  <td>Admission</td>
                  <td>Transport queue</td>
                  <td>Concurrency limit with priority and starvation handling</td>
                </tr>
                <tr>
                  <td>Spend ledger</td>
                  <td>Python SDK</td>
                  <td>One priced record per completed request</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="page-cross">
            The provider compatibility matrix and the full retry rationale are in{" "}
            <Link href="/docs/architecture/">the architecture reference</Link>.
          </p>
        </div>
      </section>

      <section className="page-section page-section--last">
        <div className="shell">
          <div className="page-cta" data-reveal>
            <div>
              <p className="page-eyebrow">Next</p>
              <h2>Watch the path decide.</h2>
              <p>
                The playground replays a deterministic request stream through
                the same admission rules so you can see a circuit trip.
              </p>
            </div>
            <div className="page-cta-actions">
              <ButtonLink href="/playground/">
                Open the playground
                <ArrowRight size={15} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink variant="ghost" href="/security/">
                Security properties
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
