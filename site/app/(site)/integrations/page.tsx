import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/site/ButtonLink";
import { PageHero } from "@/components/site/PageHero";
import { REPO } from "@/lib/content";

export const metadata: Metadata = {
  title: "Integrations",
  description:
    "Backstop wraps the OpenAI and Anthropic Python clients in-process, emits Prometheus or OpenTelemetry metrics, and offers an optional proxy mode and Redis budgets.",
};

const matrix = [
  {
    client: "OpenAI Python",
    pkg: "openai >=2.37,<4",
    runtime: "Python 3.10 to 3.12",
    status: "Wrapped",
  },
  {
    client: "Anthropic Python",
    pkg: "anthropic >=0.98,<2",
    runtime: "Python 3.10 to 3.12",
    status: "Wrapped",
  },
  {
    client: "Prometheus",
    pkg: "backstop-ai[metrics]",
    runtime: "prometheus-client >=0.20",
    status: "Metrics export",
  },
  {
    client: "OpenTelemetry",
    pkg: "backstop-ai[otel]",
    runtime: "opentelemetry-sdk >=1.20",
    status: "Metrics export",
  },
  {
    client: "HTTP proxy",
    pkg: "backstop serve",
    runtime: "backstop-ai[fastapi]",
    status: "Optional mode",
  },
  {
    client: "Redis",
    pkg: "backstop-ai[redis]",
    runtime: "Shared budgets",
    status: "Optional",
  },
  {
    client: "OpenAI TypeScript",
    pkg: "backstop-ai on npm",
    runtime: "Node.js",
    status: "Partial port",
  },
];

const outside = [
  "No Datadog exporter is shipped. Backstop emits Prometheus and OpenTelemetry metrics; forwarding them to a backend is your job, and the repository ships a Prometheus alert rule set as a starting point.",
  "No hosted control plane and no central key store. virtual_keys maps a caller key to a tenant and secret_provider resolves provider secrets, but both are indirection over keys you already hold.",
  "Not a multi-provider router. The fallback chain stays within one provider; use LiteLLM or similar for cross-provider fallback.",
  "Not LangGraph- or CrewAI-native. Those frameworks work at the SDK level only, with no framework-specific hooks.",
  "The TypeScript port covers a subset of the Python surface: no spend ledger, shadow mode or dollar budgets.",
  "Backstop does not install import hooks or monkey-patch the provider client. It replaces the HTTP transport of a client you construct.",
];

export default function IntegrationsPage() {
  return (
    <>
      <PageHero
        eyebrow="Integrations"
        title="Runs inside the client you already call."
        lede="Backstop wraps the provider client you already construct. Your application code keeps calling the SDK method it called before; the guardrail checks happen on the transport underneath."
      >
        <ButtonLink href="/docs/">Get started</ButtonLink>
        <ButtonLink variant="ghost" href="/docs/architecture/">
          Read the architecture
        </ButtonLink>
      </PageHero>

      <section className="page-section page-section--flush">
        <div className="shell">
          <dl className="product-metrics" data-reveal>
            <div>
              <dt>Wrapped clients</dt>
              <dd>OpenAI, Anthropic</dd>
            </div>
            <div>
              <dt>Python runtime</dt>
              <dd>3.10 to 3.12</dd>
            </div>
            <div>
              <dt>TypeScript</dt>
              <dd>Partial OpenAI port</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="section-head" data-reveal>
            <h2>The support matrix.</h2>
            <p>
              Pinned ranges are the versions the wrapper is built against, not a
              promise about future majors.
            </p>
          </div>
          <div className="doc-table" data-reveal>
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Package</th>
                  <th>Runtime</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr key={row.client}>
                    <td>{row.client}</td>
                    <td>
                      <code>{row.pkg}</code>
                    </td>
                    <td>{row.runtime}</td>
                    <td>{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="split">
            <div className="split-copy" data-reveal>
              <p className="page-eyebrow">Transport detection</p>
              <h2>Built from the SDK&apos;s own HTTP module.</h2>
              <p>
                {`Backstop detects whether the wrapped client uses `}
                <code>httpx</code>
                {` on older SDK majors or `}
                <code>httpx2</code>
                {` on newer ones, then builds its transport from that module.
                Wrapping sets the client to `}
                <code>max_retries=0</code>
                {` because the guardrail has to see and stop each attempt.`}
              </p>
              <p>
                Budget errors inherit from the provider&apos;s own error type, so
                an existing <code>except</code> clause still matches.
              </p>
              <p className="section-link">
                <Link className="link-arrow" href="/docs/architecture/">
                  How the request path works
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </p>
            </div>
            <div className="split-visual" data-reveal>
              <div className="doc-flow" aria-label="Client to Backstop to provider">
                <span>Your SDK client</span>
                <i aria-hidden="true">→</i>
                <span>Backstop transport</span>
                <i aria-hidden="true">→</i>
                <span>Provider</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="section-head" data-reveal>
            <h2>What is not wrapped.</h2>
            <p>
              Scope stays explicit so a missing exporter never looks like a
              broken integration.
            </p>
          </div>
          <ul className="product-steps" data-reveal>
            {outside.map((item) => (
              <li key={item}>
                <span className="product-step-index" aria-hidden="true">
                  —
                </span>
                <div>
                  <p>{item}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="page-section page-section--last">
        <div className="shell">
          <div className="page-cta" data-reveal>
            <div>
              <p className="page-eyebrow">Next</p>
              <h2>Wrap your first client.</h2>
              <p>
                Install the package, run the keyless verification, and put a
                token ceiling on the client your agent already uses.
              </p>
            </div>
            <div className="page-cta-actions">
              <ButtonLink href="/get-started/">Get started</ButtonLink>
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
