import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { resources } from "@/lib/content";

export function ResourcesStrip() {
  return (
    <section className="resources-section" aria-labelledby="resources-title">
      <div className="shell">
        <div className="resources-head" data-reveal>
          <div>
            <h2 id="resources-title">Read the system.</h2>
          </div>
          <p>
            The quickstart, the transport design and the measured control-path
            overhead. Everything on the page is documented in the repository.
          </p>
        </div>

        <div className="resources" data-reveal-group>
          {resources.map((resource) => (
            <Link className="resource" href={resource.href} key={resource.href}>
              <span>{resource.label}</span>
              <h3>{resource.title}</h3>
              <p>{resource.description}</p>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
