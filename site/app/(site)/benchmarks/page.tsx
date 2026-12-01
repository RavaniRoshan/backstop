import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/site/ButtonLink";
import { CodeBlock } from "@/components/site/CodeBlock";
import { PageHero } from "@/components/site/PageHero";
import { REPO } from "@/lib/content";

export const metadata: Metadata = {
  title: "Benchmarks",
  description:
    "The committed Backstop control-path benchmark: 0.0972 ms p50 on a 94 B payload, 0.1012 ms at 4 KB, 2,000 requests per case on Linux with CPython 3.12.3.",
};

const results = [
  {
    payload: "94 B",
    p50: "0.0972 ms",
    p99: "0.1318 ms",
  },
  {
    payload: "4 KB",
    p50: "0.1012 ms",
    p99: "0.1105 ms",
  },
];

const method = [
  {
    title: "Two payload sizes",
    body: "Each case runs 2,000 requests through the control path with a 94 B and a 4 KB payload so per-request overhead is separated from request size.",
  },
  {
    title: "Host conditions",
    body: "Linux x86_64, CPython 3.12.3, httpx 0.28.1, openai 2.46.0 and anthropic 0.116.0. The snapshot is dated 2026-10-20.",
  },
  {
    title: "Budgets and circuit state",
    body: "The burst and steady-state scenarios reproduce exactly. The error-storm and budget-hit scenarios are indicative because they depend on failure timing.",
  },
  {
    title: "The p99 check",
    body: "backstop benchmark fails if the p99 control path crosses 5 ms, so a regression in the guardrail shows up as a red run rather than a slow page.",
  },
];

const reproduce = `pip install "backstop-ai"
backstop benchmark`;

export default function BenchmarksPage() {
  return (
    <>
      <PageHero
        eyebrow="Benchmarks"
        title="The guardrail costs a fraction of a millisecond."
        lede="A committed snapshot measures the control path on its own: budget checks, circuit state and admission, with no provider call in the loop."
      >
        <ButtonLink href="/docs/benchmarks/">Read the methodology</ButtonLink>
        <ButtonLink variant="ghost" href="/playground/">
          Try the playground
        </ButtonLink>
      </PageHero>

      <section className="page-section page-section--flush">
        <div className="shell">
          <dl className="product-metrics" data-reveal>
            <div>
              <dt>p50 control path</dt>
              <dd>0.0972 ms</dd>
            </div>
            <div>
              <dt>4 KB payload</dt>
              <dd>0.1012 ms</dd>
            </div>
            <div>
              <dt>Requests per case</dt>
              <dd>2,000</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="section-head" data-reveal>
            <h2>Measured overhead.</h2>
            <p>
              Adder to the SDK request path, not total request latency. A real
              provider call takes orders of magnitude longer.
            </p>
          </div>
          <div className="doc-table" data-reveal>
            <table>
              <thead>
                <tr>
                  <th>Payload</th>
                  <th>p50</th>
                  <th>p99</th>
                </tr>
              </thead>
              <tbody>
                {results.map((row) => (
                  <tr key={row.payload}>
                    <td>{row.payload}</td>
                    <td>
                      <code>{row.p50}</code>
                    </td>
                    <td>
                      <code>{row.p99}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="page-cross">
            Snapshot committed 2026-10-20. Host details and per-scenario notes
            live in{" "}
            <a
              href={`${REPO}/blob/main/docs/benchmark-results-2026-10-20.md`}
              rel="noreferrer"
            >
              the repository
            </a>
            .
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="shell product-body">
          <div className="product-steps-col">
            <p className="page-eyebrow">Method</p>
            <h2>What the number includes.</h2>
            <ol className="product-steps" data-reveal>
              {method.map((item, index) => (
                <li key={item.title}>
                  <span className="product-step-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <aside className="product-aside">
            <div className="product-panel" data-reveal>
              <p className="product-panel-label">Reproduce it</p>
              <CodeBlock code={reproduce} label="Shell" />
            </div>
            <div className="product-panel" data-reveal>
              <p className="product-panel-label product-panel-label--note">
                These numbers come from the committed snapshot. Run the command
                on your host before quoting them for capacity planning.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section page-section--last">
        <div className="shell">
          <div className="page-cta" data-reveal>
            <div>
              <p className="page-eyebrow">Next</p>
              <h2>See enforcement move.</h2>
              <p>
                The playground runs the same admission rules against a
                deterministic request stream so you can watch a budget exhaust.
              </p>
            </div>
            <div className="page-cta-actions">
              <ButtonLink href="/playground/">
                Open the playground
                <ArrowRight size={15} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink variant="ghost" href="/docs/benchmarks/">
                Benchmark reference
              </ButtonLink>
            </div>
          </div>
          <p className="page-cross">
            Comparing guardrails instead? <Link href="/architecture/">See where Backstop sits in the request path</Link>
          </p>
        </div>
      </section>
    </>
  );
}
