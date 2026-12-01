import { ArrowRight } from "@backstop/icons";
import { Link } from "@/lib/link";

const failures = [
  {
    index: "01",
    title: "A loop that does not stop",
    body: "An agent retries a failing tool or re-reads the same context. Prompt instructions are advisory; the loop executes until something outside it says no.",
  },
  {
    index: "02",
    title: "Retries that multiply spend",
    body: "A degraded provider turns one request into several. Each retry is another billable call, and nothing in the SDK path counts them.",
  },
  {
    index: "03",
    title: "One worker, one wallet",
    body: "A batch job and an interactive agent share a provider key. The batch exhausts the account before the request a user is waiting on reaches the model.",
  },
];

export function ProblemSection() {
  return (
    <section className="section problem-section" aria-labelledby="problem-title">
      <div className="shell">
        <div className="problem-head" data-reveal>
          <p className="page-eyebrow">The failure mode</p>
          <h2 id="problem-title">
            An agent does not stop because the invoice grows.
          </h2>
          <p>
            LLM clients will happily dispatch the next request. The expensive
            failures are not bad prompts — they are loops, retries and shared
            keys that keep spending after the work stopped being useful.
          </p>
        </div>

        <ol className="problem-list" data-reveal-group>
          {failures.map((failure) => (
            <li key={failure.index}>
              <span className="problem-index">{failure.index}</span>
              <div>
                <h3>{failure.title}</h3>
                <p>{failure.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="problem-answer" data-reveal>
          <p>
            Backstop moves the decision into the request path: a budget, a
            circuit and a concurrency limit checked in your process, before the
            provider is called.
          </p>
          <Link className="link-arrow" href="/product/budget-enforcement/">
            See how enforcement works
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
