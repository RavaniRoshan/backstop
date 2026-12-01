import type { ReactNode } from "react";

export function PageHead({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="app-page-head">
      <div>
        <p className="app-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="app-lede">{lede}</p>
      </div>
      {children ? <div className="app-head-meta">{children}</div> : null}
    </header>
  );
}
