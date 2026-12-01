import { useState } from "react";
import { Link } from "@/lib/link";
import { workspace } from "@/lib/telemetry";

const STORAGE_KEY = "backstop-console-started";

const STEPS = [
  {
    href: "/dashboard/requests/?outcome=blocked",
    title: "Inspect a blocked request",
    detail: "Open the decision log filtered to blocks.",
  },
  {
    href: "/dashboard/policies/",
    title: "Read the policy that stopped it",
    detail: "See the ceiling, mode and scope behind the block.",
  },
  {
    href: "/playground/",
    title: "Replay it in the playground",
    detail: "Change the budget and watch the same run diverge.",
  },
];

export function FirstRun() {
  const [dismissed, setDismissed] = useState(
    () =>
      typeof window !== "undefined" &&
      window.localStorage.getItem(STORAGE_KEY) === "1",
  );

  if (!workspace.simulated || dismissed) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Storage can be unavailable; hiding for this view is enough.
    }
    setDismissed(true);
  }

  return (
    <section className="app-firstrun" aria-labelledby="firstrun-title">
      <div className="app-firstrun-copy">
        <p className="app-eyebrow">First run</p>
        <h2 id="firstrun-title">This workspace is a fixture</h2>
        <p>
          No runtime is connected to this build. Follow one blocked request from
          decision to policy, then replay the same run in the playground.
        </p>
        <button type="button" className="app-reset" onClick={dismiss}>
          Dismiss
        </button>
      </div>
      <ol className="app-firstrun-steps">
        {STEPS.map((step, index) => (
          <li key={step.href}>
            <Link href={step.href}>
              <i aria-hidden="true">{index + 1}</i>
              <span>
                <strong>{step.title}</strong>
                <small>{step.detail}</small>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
