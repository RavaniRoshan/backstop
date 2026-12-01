"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Guardrail } from "@/src/scenes/Guardrails";
import type { FeatureKind } from "@/lib/content";

export function FeatureCard({
  kind,
  title,
  description,
  action,
  href,
}: {
  kind: FeatureKind;
  title: string;
  description: string;
  action: string;
  href: string;
}) {
  const [replay, setReplay] = useState(0);

  return (
    <article className={`feature feature--${kind}`}>
      <div className="feature-copy">
        <h3>
          <Link href={href}>{title}</Link>
        </h3>
        <p>{description}</p>

        <div className="feature-actions">
          <button
            type="button"
            className="feature-link"
            onClick={() => setReplay((value) => value + 1)}
          >
            {action}
            <ArrowRight size={14} aria-hidden="true" />
            <span className="sr-only">: replay the {title} demo</span>
          </button>
          <Link className="feature-more" href={href}>
            Details
          </Link>
        </div>
      </div>

      <div className="feature-visual">
        <Guardrail kind={kind} replay={replay} />
      </div>
    </article>
  );
}
