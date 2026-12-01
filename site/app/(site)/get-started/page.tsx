import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/site/ButtonLink";
import { CodeBlock } from "@/components/site/CodeBlock";
import { PageHero } from "@/components/site/PageHero";
import { ProviderPicker } from "@/components/site/ProviderPicker";
import { REPO } from "@/lib/content";

export const metadata: Metadata = {
  title: "Get started",
  description:
    "Install the Backstop Python SDK, pick OpenAI or Anthropic, wrap the client with a token budget, and run the keyless verification in four steps.",
};

const verifyCode = "backstop verify";

const steps = [
  {
    title: "Install the SDK",
    body: "Use Python 3.10 to 3.12. The base package wraps OpenAI; the Anthropic extra installs the client the wrapper expects.",
  },
  {
    title: "Wrap the client",
    body: "Pass the provider client to Backstop.wrap with a token budget. The returned object keeps the provider interface, and the client moves to max_retries=0.",
  },
  {
    title: "Verify without a key",
    body: "The verification runs enforcement against a local mock transport. Under a 500-token budget it admits two calls and blocks eight, saving 2,000 tokens.",
  },
  {
    title: "Choose the next surface",
    body: "Read the capability pages for circuit breaking, concurrency and isolation, or run the interactive guardrail demos.",
  },
];

export default function GetStartedPage() {
  return (
    <>
      <PageHero
        eyebrow="Get started"
        title="Four steps to a hard token ceiling."
        lede="Install the package, wrap the client you already use, run the keyless verification, then point your agent at the limit. No API key is needed to see enforcement work."
      >
        <ButtonLink href="/docs/">Read the quickstart</ButtonLink>
        <ButtonLink variant="ghost" href="/playground/">
          Try the playground
        </ButtonLink>
      </PageHero>

      <section className="page-section page-section--flush">
        <div className="shell">
          <div className="section-head" data-reveal>
            <h2>Pick your provider.</h2>
            <p>
              Both clients take the same wrap call. Only the install line and
              the imported class change.
            </p>
          </div>
          <ProviderPicker />
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <ol className="product-steps" data-reveal>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="product-step-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                  {index === 2 ? (
                    <div className="product-inline">
                      <CodeBlock code={verifyCode} label="Shell" />
                    </div>
                  ) : null}
                  {index === 3 ? (
                    <div className="page-actions">
                      <ButtonLink href="/docs/" size="sm">
                        Documentation
                      </ButtonLink>
                      <ButtonLink variant="ghost" size="sm" href="/guardrails/">
                        Guardrail demos
                      </ButtonLink>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page-section">
        <div className="shell product-body">
          <div className="product-steps-col">
            <p className="page-eyebrow">What the wrap preserves</p>
            <h2>Your call sites do not change.</h2>
            <p>
              The wrapper installs a transport and returns the same client type.
              Budget errors subclass the provider error, so an existing{" "}
              <code>except</code> clause still matches.
            </p>
            <p className="section-link">
              <Link className="link-arrow" href="/docs/python-sdk/">
                Python SDK reference
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </p>
          </div>
          <aside className="product-aside">
            <div className="product-panel" data-reveal>
              <p className="product-panel-label">Not changed</p>
              <ul className="product-list">
                <li>The provider interface and method signatures.</li>
                <li>The credential the client already holds.</li>
                <li>The provider error hierarchy.</li>
              </ul>
            </div>
            <div className="product-panel" data-reveal>
              <p className="product-panel-label">Changed</p>
              <ul className="product-list">
                <li>The HTTP transport is replaced.</li>
                <li>Client retries move to the guardrail.</li>
                <li>A budget, circuit and queue are attached.</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section page-section--last">
        <div className="shell">
          <div className="page-cta" data-reveal>
            <div>
              <p className="page-eyebrow">Next</p>
              <h2>Read the contract, then ship it.</h2>
              <p>
                The architecture reference covers the request path, retries and
                provider ranges. The repository has the full source.
              </p>
            </div>
            <div className="page-cta-actions">
              <ButtonLink href="/docs/architecture/">Architecture</ButtonLink>
              <ButtonLink
                variant="ghost"
                href={`${REPO}`}
                external
                icon={<ArrowRight size={15} aria-hidden="true" />}
              >
                View on GitHub
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
