import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { ButtonLink } from "./ButtonLink";
import { CodeBlock } from "./CodeBlock";
import { PageHero } from "./PageHero";
import { Guardrail } from "@/scenes/Guardrails";
import type { CapabilityPage } from "@/lib/ecosystem";

const sceneCaptions: Record<string, string> = {
  isolation: "Two wrapped clients, each with its own budget.",
  breaker: "Closed, open and half-open, driven by provider health.",
  queue: "Priority admission inside a concurrency limit.",
  shadow: "A policy observed without enforcing it.",
};

const docsLabels: Record<string, string> = {
  "/docs/architecture/": "Read the architecture",
  "/runtime/": "Open the runtime dashboard",
};

export function ProductPageView({ page }: { page: CapabilityPage }) {
  const scene = page.scene ?? "queue";

  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} lede={page.lede}>
        <ButtonLink href="/docs/">Get started</ButtonLink>
        <ButtonLink variant="ghost" href={page.docsHref}>
          {docsLabels[page.docsHref] ?? "Read the documentation"}
        </ButtonLink>
      </PageHero>

      <section className="page-section page-section--flush">
        <div className="shell">
          <dl className="product-metrics" data-reveal>
            {page.metrics.map((metric) => (
              <div key={metric.label}>
                <dt>{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="page-section">
        <div className="shell product-body">
          <div className="product-steps-col">
            <p className="page-eyebrow">How it works</p>
            <h2>The decision happens before dispatch.</h2>
            <ol className="product-steps" data-reveal>
              {page.steps.map((step, index) => (
                <li key={step.title}>
                  <span className="product-step-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="product-aside">
            {page.code ? (
              <div className="product-panel">
                <p className="product-panel-label">The wrap</p>
                <CodeBlock code={page.code.source} label={page.code.label} />
              </div>
            ) : null}
            <div className="product-panel">
              <p className="product-panel-label product-panel-label--note">
                {sceneCaptions[scene]}
              </p>
              <div className="product-scene">
                <Guardrail kind={scene} replay={0} />
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section page-section--last">
        <div className="shell">
          <div className="page-cta">
            <div>
              <p className="page-eyebrow">Next</p>
              <h2>Put a hard limit in the request path.</h2>
              <p>
                Wrap an OpenAI or Anthropic client, set a token ceiling, and
                catch the error your agent loop should have stopped at.
              </p>
            </div>
            <div className="page-cta-actions">
              <ButtonLink href="/docs/">Install Backstop</ButtonLink>
              <ButtonLink variant="ghost" href="/guardrails/">
                Run the guardrail demos
                <ArrowRight size={15} aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
          <p className="page-cross">
            Looking for a use case instead?{" "}
            <Link href="/solutions/ai-agents/">See how agents use the limit</Link>
          </p>
        </div>
      </section>
    </>
  );
}
