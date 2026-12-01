import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { ButtonLink } from "./ButtonLink";
import { PageHero } from "./PageHero";
import { ScenarioCard } from "./ScenarioCard";
import type { SolutionPage } from "@/lib/ecosystem";

export function SolutionPageView({ page }: { page: SolutionPage }) {
  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} lede={page.lede}>
        <ButtonLink href={page.docsHref}>See the mechanism</ButtonLink>
        <ButtonLink variant="ghost" href="/docs/">
          Read the quickstart
        </ButtonLink>
      </PageHero>

      <section className="page-section page-section--flush">
        <div className="shell">
          <div className="solution-problem" data-reveal>
            <p className="page-eyebrow">The failure mode</p>
            <p className="solution-problem-copy">{page.problem}</p>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="shell solution-body">
          <div className="solution-points-col">
            <p className="page-eyebrow">What changes</p>
            <h2>Advisory instructions become a runtime boundary.</h2>
            <ul className="solution-points" data-reveal>
              {page.points.map((point, index) => (
                <li key={point.title}>
                  <span className="solution-point-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{point.title}</h3>
                    <p>{point.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <ScenarioCard
            label={page.scenario.label}
            steps={page.scenario.steps}
          />
        </div>
      </section>

      <section className="page-section page-section--last">
        <div className="shell">
          <div className="page-cta">
            <div>
              <p className="page-eyebrow">Next</p>
              <h2>Try the enforcement path yourself.</h2>
              <p>
                Run the keyless verification, then wire the same budget into the
                agent you already operate.
              </p>
            </div>
            <div className="page-cta-actions">
              <ButtonLink href="/docs/">Start with the quickstart</ButtonLink>
              <ButtonLink variant="ghost" href="/guardrails/">
                Explore the guardrails
                <ArrowRight size={15} aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
          <p className="page-cross">
            Prefer the product view?{" "}
            <Link href={page.docsHref}>Read how the control works</Link>
          </p>
        </div>
      </section>
    </>
  );
}
