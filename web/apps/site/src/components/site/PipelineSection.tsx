import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { Pipeline } from "@/scenes/Flows";

export function PipelineSection() {
  return (
    <section className="section" id="lifecycle">
      <div className="shell split">
        <div className="split-copy" data-reveal="left">
          <h2>Follow the request.</h2>
          <p>
            Every call enters the wrapped SDK, passes the budget, circuit and
            concurrency checks, then reaches the provider only if it is
            admitted. A blocked call never leaves your process.
          </p>
          <Link className="link-arrow" href="/docs/architecture/">
            Read the architecture
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="split-visual" data-reveal="right">
          <Pipeline />
        </div>
      </div>
    </section>
  );
}
