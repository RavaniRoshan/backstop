import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { stackIcons, type StackName } from "@/lib/stack-icons";

const items: { name: StackName; label: string }[] = [
  { name: "python", label: "Python" },
  { name: "typescript", label: "TypeScript" },
  { name: "openai", label: "OpenAI" },
  { name: "anthropic", label: "Anthropic" },
  { name: "redis", label: "Redis" },
];

const sequence = [...items, ...items, ...items];

function StackRow({
  reverse,
  hidden,
}: {
  reverse?: boolean;
  hidden: boolean;
}) {
  const ordered = reverse ? [...sequence].reverse() : sequence;

  return (
    <div
      className={`stack-track${reverse ? " stack-track--reverse" : ""}`}
      aria-hidden={hidden ? "true" : undefined}
    >
      {[0, 1].map((copy) => (
        <ul className="stack-set" key={copy}>
          {ordered.map((item, index) => (
            <li className="stack-tile" key={`${copy}-${index}`}>
              <svg
                viewBox="0 0 24 24"
                width={22}
                height={22}
                aria-hidden="true"
                focusable="false"
              >
                <path d={stackIcons[item.name]} fill="currentColor" />
              </svg>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export function StackMarquee() {
  return (
    <section className="section stack-section" aria-labelledby="stack-title">
      <div className="shell">
        <div className="stack-panel" data-reveal>
          <div className="stack-copy">
            <p className="stack-eyebrow">Supported today</p>
            <h2 id="stack-title">Whatever your stack, it guards the call.</h2>
            <p>
              Backstop wraps OpenAI and Anthropic clients inside your process.
              The Python SDK and the TypeScript port share one enforcement
              model, with optional Redis budgets across replicas.
            </p>
            <Link className="btn btn--primary" href="/docs/">
              Read the quickstart
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="stack-marquee" aria-hidden="true">
            <div className="stack-row">
              <StackRow hidden />
            </div>
            <div className="stack-row">
              <StackRow reverse hidden />
            </div>
          </div>

          <p className="sr-only">
            Supported today: Python, TypeScript, OpenAI, Anthropic and Redis.
          </p>
        </div>
      </div>
    </section>
  );
}
