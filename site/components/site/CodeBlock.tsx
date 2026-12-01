"use client";

import { CopyButton } from "./CopyButton";

export function CodeBlock({
  code,
  label = "Python",
}: {
  code: string;
  label?: string;
}) {
  return (
    <div className="code-block">
      <div className="code-block-bar">
        <span>{label}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
