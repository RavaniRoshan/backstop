import { BookOpen, Terminal } from "@backstop/icons";
import { ButtonLink } from "./ButtonLink";
import { CopyButton } from "./CopyButton";
import { HeroArt } from "./HeroArt";
import { REPO, VERSION } from "@/lib/content";

export function Hero() {
  return (
    <section className="hero">
      <div className="hero-grid">
        <div className="hero-copy">
          <div className="hero-copy-main">
            <div className="hero-release">
              <i className="dot" aria-hidden="true" />
              <a href={`${REPO}/releases/tag/${VERSION}`}>{VERSION}</a>
              <span className="sep" aria-hidden="true" />
              <span>Open-source Python SDK</span>
            </div>

            <h1>
              <span className="hero-line hero-line--muted">Introducing{" "}</span>
              <span className="hero-line">
                Backstop<span className="period">.</span>
              </span>
            </h1>

            <p className="hero-sub">
              Hard token and dollar budgets, circuit breaking and priority
              admission for OpenAI and Anthropic clients. Enforced in-process,
              before dispatch. One wrap call.
            </p>

            <div className="hero-actions">
              <ButtonLink href="/#quickstart" icon={<Terminal size={16} />}>
                Install Backstop
              </ButtonLink>
              <ButtonLink
                href="/docs/"
                variant="ghost"
                icon={<BookOpen size={16} />}
              >
                Read the docs
              </ButtonLink>
            </div>

            <div className="hero-install">
              <code>pip install &quot;backstop-ai&quot;</code>
              <CopyButton
                text={'pip install "backstop-ai"'}
                label="Copy install command"
                iconOnly
              />
            </div>
          </div>

          <div className="hero-proof" aria-label="Control path facts">
            <div>
              <strong>0.0972 ms</strong>
              <span>p50 control path</span>
            </div>
            <div>
              <strong>8 / 10</strong>
              <span>calls blocked offline</span>
            </div>
            <div>
              <strong>1 wrap</strong>
              <span>no proxy required</span>
            </div>
          </div>
        </div>

        <HeroArt />
      </div>
    </section>
  );
}
