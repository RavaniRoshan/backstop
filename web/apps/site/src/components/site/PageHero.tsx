import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <div className="shell">
        <p className="page-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-lede">{lede}</p>
        {children ? <div className="page-actions">{children}</div> : null}
      </div>
    </section>
  );
}
