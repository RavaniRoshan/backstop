import type { Metadata } from "next";
import { ButtonLink } from "@/components/site/ButtonLink";

export const metadata: Metadata = {
  title: "Not found",
};

export default function NotFound() {
  return (
    <section className="subhero">
      <div className="shell">
        <h1>No route here.</h1>
        <p>
          That page does not exist. The quickstart is the fastest way back to a
          guarded request.
        </p>
        <div className="hero-actions">
          <ButtonLink href="/docs/">Open the quickstart</ButtonLink>
          <ButtonLink href="/" variant="ghost">
            Back home
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
