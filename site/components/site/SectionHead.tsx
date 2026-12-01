import type { ReactNode } from "react";

export function SectionHead({
  title,
  children,
  id,
}: {
  title: ReactNode;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <div className="section-head" data-reveal>
      <div>
        <h2 id={id}>{title}</h2>
      </div>
      {children}
    </div>
  );
}
