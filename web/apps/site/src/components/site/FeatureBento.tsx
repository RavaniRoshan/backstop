import { Link } from "@/lib/link";
import { ArrowRight } from "@backstop/icons";
import { features } from "@/lib/content";
import { FeatureCard } from "./FeatureCard";

export function FeatureBento({ showLink = true }: { showLink?: boolean }) {
  return (
    <section className="section section--features" id="product">
      <div className="shell">
        <div className="features-head" data-reveal>
          <h2>Control every call.</h2>
          <p>
            Set the rules where your agent runs. Backstop checks each request
            before the SDK sends it, then lets the provider see only what fits.
          </p>
        </div>

        <div className="feature-mosaic" data-reveal-group>
          <article className="feature feature--statement">
            <p>
              Deterministic limits for every call, tool use, retry, batch,
              sub-agent, shared budget, provider failover, and replay.
            </p>
          </article>

          <article className="feature feature--wrap">
            <div className="feature-copy">
              <h3>One wrap, before dispatch.</h3>
              <p>
                The wrapped client checks each request in your process. A call
                that does not fit the budget never reaches the provider.
              </p>
              <Link className="feature-link" href="/docs/">
                Read the quickstart
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="feature-visual" aria-hidden="true">
              <div className="wrap-panel">
                <div className="wrap-head">
                  <span>agent.py</span>
                  <span className="wrap-chip">In-process</span>
                </div>
                <pre className="wrap-code">
                  <span className="wrap-line">
                    <i>1</i>
                    <span>
                      <b className="syn-key">from</b> backstop{" "}
                      <b className="syn-key">import</b>{" "}
                      <b className="syn-class">Backstop</b>
                    </span>
                  </span>
                  <span className="wrap-line">
                    <i>2</i>
                    <span>
                      <b className="syn-key">from</b> openai{" "}
                      <b className="syn-key">import</b>{" "}
                      <b className="syn-class">OpenAI</b>
                    </span>
                  </span>
                  <span className="wrap-line">
                    <i>3</i>
                    <span />
                  </span>
                  <span className="wrap-line">
                    <i>4</i>
                    <span>
                      client = <b className="syn-class">Backstop</b>(
                      <b className="syn-class">OpenAI</b>(), budget=
                      <b className="syn-num">50_000</b>)
                    </span>
                  </span>
                  <span className="wrap-line">
                    <i>5</i>
                    <span>
                      resp = client.chat.completions.create(
                      <b className="syn-string">"gpt-4.1-mini"</b>, ...)
                    </span>
                  </span>
                </pre>
                <div className="wrap-meter">
                  <span>Tokens admitted</span>
                  <span className="wrap-meter-bar">
                    <i />
                  </span>
                  <b>41,208 / 50,000</b>
                </div>
              </div>
            </div>
          </article>

          {features.map((feature) => (
            <FeatureCard key={feature.kind} {...feature} />
          ))}
        </div>

        {showLink && (
          <Link className="section-link" href="/guardrails/">
            Explore all guardrails
            <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </section>
  );
}
