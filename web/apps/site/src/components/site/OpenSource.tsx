import { Link } from "@/lib/link";
import { ArrowUpRight } from "@backstop/icons";
import { REPO, VERSION } from "@/lib/content";

const facts = [
  { label: "License", value: "MIT" },
  { label: "Release", value: VERSION },
  { label: "PyPI", value: "backstop-ai" },
  { label: "Python", value: "3.10 to 3.12" },
  { label: "OpenAI", value: ">=2.37,<4" },
  { label: "Anthropic", value: ">=0.98,<2" },
];

const links = [
  { label: "Changelog", href: `${REPO}/blob/main/CHANGELOG.md` },
  { label: "Contributing", href: `${REPO}/blob/main/CONTRIBUTING.md` },
  { label: "Security policy", href: `${REPO}/blob/main/SECURITY.md` },
  { label: "Threat model", href: "/docs/threat-model/" },
];

export function OpenSource() {
  return (
    <section className="section opensource-section" aria-labelledby="opensource-title">
      <div className="shell">
        <div className="opensource" data-reveal>
          <div className="opensource-copy">
            <p className="page-eyebrow">Open source</p>
            <h2 id="opensource-title">
              One process, one licence, nothing to sign up for.
            </h2>
            <p>
              Backstop is an MIT-licensed library you install next to your SDK.
              There is no hosted control plane, no account and no key exchange.
              The repository carries the benchmarks, the threat model and the
              release process that back the claims on this page.
            </p>
            <div className="opensource-actions">
              <Link className="btn btn--primary" href="/get-started/">
                Get started
              </Link>
              <a
                className="btn btn--ghost"
                href={REPO}
                target="_blank"
                rel="noreferrer noopener"
              >
                View the repository
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          <dl className="opensource-facts">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <ul className="opensource-links" data-reveal>
          {links.map((link) =>
            link.href.startsWith("/") ? (
              <li key={link.label}>
                <Link href={link.href}>
                  {link.label}
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </li>
            ) : (
              <li key={link.label}>
                <a href={link.href} target="_blank" rel="noreferrer noopener">
                  {link.label}
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </li>
            ),
          )}
        </ul>
      </div>
    </section>
  );
}
