import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { Budget } from "@/scenes/Flows";

export function BudgetSection() {
  return (
    <section className="section" id="budgets">
      <div className="shell split split--reverse">
        <div className="split-copy" data-reveal="right">
          <h2>Give agents a hard ceiling.</h2>
          <p>
            A shared parent budget can cap the whole workflow while each agent
            keeps its own allowance. Send a request and watch the parent ceiling
            hold the next call before it reaches a provider.
          </p>
          <Link className="link-arrow" href="/guardrails/">
            See the guardrails
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="split-visual" data-reveal="left">
          <Budget />
        </div>
      </div>
    </section>
  );
}
