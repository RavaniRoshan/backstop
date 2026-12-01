import { ArrowUpRight } from "@backstop/icons";
import { ButtonLink } from "./ButtonLink";
import { REPO } from "@/lib/content";

export function Closing() {
  return (
    <section className="closing">
      <img
        className="closing-img"
        src="/assets/terrain.webp"
        alt=""
        width={2172}
        height={724}
        loading="lazy"
      />
      <div className="closing-scrim" aria-hidden="true" />
      <div className="shell closing-inner" data-reveal="scale">
        <h2>Run your first guarded request.</h2>
        <p>
          No key needed for the offline proof: two calls admitted, eight
          blocked, 2,000 tokens saved. Then wrap your own client with the same
          one line.
        </p>
        <div className="closing-actions">
          <ButtonLink href="/docs/" variant="light">
            Open the quickstart
          </ButtonLink>
          <ButtonLink
            href={REPO}
            variant="onDark"
            external
            icon={<ArrowUpRight size={16} />}
          >
            View on GitHub
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
