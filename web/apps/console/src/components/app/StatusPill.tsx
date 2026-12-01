const tones: Record<string, string> = {
  allowed: "ok",
  queued: "accent",
  blocked: "danger",
  circuit_open: "warn",
  closed: "ok",
  open: "danger",
  "half-open": "warn",
  operational: "ok",
  degraded: "warn",
  paused: "warn",
  running: "accent",
  capped: "danger",
  idle: "",
  enforce: "accent",
  shadow: "warn",
  healthy: "ok",
  warning: "warn",
  exhausted: "danger",
  firing: "danger",
  pending: "warn",
  inactive: "",
};

export function StatusPill({
  status,
  tone: toneOverride,
}: {
  status: string;
  tone?: string;
}) {
  const tone = toneOverride ?? tones[status];
  const label = status.replaceAll("_", " ");

  return (
    <span className={`app-pill${tone ? ` app-pill--${tone}` : ""}`}>
      {label}
    </span>
  );
}
