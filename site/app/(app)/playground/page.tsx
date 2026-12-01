import type { Metadata } from "next";
import { PageHead } from "@/components/app/PageHead";
import { Playground } from "@/components/app/Playground";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "A deterministic browser simulation of Backstop budget enforcement, concurrency slots and circuit breaking. Clearly labeled simulated.",
};

export default function PlaygroundPage() {
  return (
    <div className="app-page">
      <PageHead
        eyebrow="Simulate"
        title="Runtime playground"
        lede="Move the budget, load and failure sliders to watch admission decisions change. The model is deterministic and runs entirely in your browser."
      >
        <span className="app-chip">Browser model</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <Playground />
    </div>
  );
}
