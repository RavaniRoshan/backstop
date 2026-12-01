import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { solutionPages } from "@/lib/ecosystem";

export function UseCases() {
  return (
    <section className="section usecases-section" aria-labelledby="usecases-title">
      <div className="shell">
        <div className="usecases-head" data-reveal>
          <div>
            <p className="page-eyebrow">Use cases</p>
            <h2 id="usecases-title">Where the limit has to live.</h2>
          </div>
          <p>
            The same wrapper fits a single agent, a coding session, and a fleet
            of workers. What changes is the shape of the boundary, not the
            enforcement path.
          </p>
        </div>

        <div className="usecase-grid" data-reveal-group>
          {solutionPages.map((page, index) => (
            <Link
              className="usecase"
              href={`/solutions/${page.slug}/`}
              key={page.slug}
            >
              <span className="usecase-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3>{page.title}</h3>
              <p>{page.lede}</p>
              <span className="usecase-link">
                Read the use case
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
