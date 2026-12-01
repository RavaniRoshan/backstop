import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/site/ButtonLink";
import { PageHero } from "@/components/site/PageHero";
import { REPO } from "@/lib/content";

export const metadata: Metadata = {
  title: "Security",
  description:
    "Backstop enforces in-process, keeps provider credentials with the SDK, owns retries, ships MIT licensed, and states clearly what it does not claim.",
};

const properties = [
  {
    title: "No extra network hop",
    body: "The budget, circuit and admission checks run inside your Python process on the transport. Requests are not proxied through a Backstop service.",
  },
  {
    title: "Credentials stay with the client",
    body: "You construct the provider client and give it your key. Backstop wraps that object; it does not read, copy or transmit the credential.",
  },
  {
    title: "Retry ownership is explicit",
    body: "Wrapping sets max_retries=0 so the guardrail sees every attempt. Retries, backoff and jitter happen in the transport where the circuit state can stop them.",
  },
  {
    title: "Optional state is operator-run",
    body: "Budgets are local to the process by default. Shared budgets across replicas use the optional Redis integration that you host and configure.",
  },
  {
    title: "Shadow before you enforce",
    body: "Shadow mode records which calls a policy would block while the workload keeps running, so a new ceiling can be evaluated before it can break production.",
  },
  {
    title: "MIT licensed",
    body: "The package is MIT licensed. Review the repository for the full text and the dependency list before redistribution.",
  },
];

const notClaimed = [
  "No hosted control plane, gateway or managed service is required or sold.",
  "No SOC 2, ISO 27001 or similar certification is claimed.",
  "No audit-log storage, long-term retention or tamper-evident record is provided.",
  "No secret manager integration is included; provider keys follow your existing application configuration.",
];

export default function SecurityPage() {
  return (
    <>
      <PageHero
        eyebrow="Security"
        title="A guardrail that stays in your process."
        lede="Backstop is a library, not a gateway. Enforcement happens on the SDK transport, credentials never leave the client you built, and the operational boundaries are stated up front."
      >
        <ButtonLink href="/docs/architecture/">Read the architecture</ButtonLink>
        <ButtonLink
          variant="ghost"
          href={`${REPO}/issues`}
          external
          icon={<ArrowRight size={15} aria-hidden="true" />}
        >
          Report an issue
        </ButtonLink>
      </PageHero>

      <section className="page-section page-section--flush">
        <div className="shell">
          <dl className="product-metrics" data-reveal>
            <div>
              <dt>Enforcement</dt>
              <dd>In-process</dd>
            </div>
            <div>
              <dt>Credentials</dt>
              <dd>Stay with the SDK</dd>
            </div>
            <div>
              <dt>License</dt>
              <dd>MIT</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="section-head" data-reveal>
            <h2>What the design guarantees.</h2>
            <p>
              Each property is a consequence of where the code runs, not a
              separate feature you have to enable.
            </p>
          </div>
          <ul className="product-steps" data-reveal>
            {properties.map((item, index) => (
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
          </ul>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="split">
            <div className="split-copy" data-reveal>
              <p className="page-eyebrow">Scope</p>
              <h2>What Backstop does not claim.</h2>
              <p>
                A security page is only useful if it is specific about the
                boundary. These are the things Backstop is not.
              </p>
              <p className="section-link">
                <Link className="link-arrow" href="/docs/contributing/">
                  Contribution and disclosure guidance
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </p>
            </div>
            <ul className="product-steps" data-reveal>
              {notClaimed.map((item) => (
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
        </div>
      </section>

      <section className="page-section page-section--last">
        <div className="shell">
          <div className="page-cta" data-reveal>
            <div>
              <p className="page-eyebrow">Next</p>
              <h2>Verify before you deploy.</h2>
              <p>
                Run the keyless verification to see admission and blocking with
                a local mock transport, then read the architecture notes.
              </p>
            </div>
            <div className="page-cta-actions">
              <ButtonLink href="/get-started/">Get started</ButtonLink>
              <ButtonLink variant="ghost" href="/docs/architecture/">
                Architecture notes
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
