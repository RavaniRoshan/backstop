import { PageHead } from "@/components/app/PageHead";
import { Playground } from "@/components/app/Playground";

export default function PlaygroundPage() {
  return (
    <div className="app-page">
      <PageHead
        eyebrow="Simulate"
        title="Runtime playground"
        lede="Move the budget, load and failure sliders to watch admission decisions change. The model is deterministic and runs entirely in your browser — and the panel below turns the same ceiling into a real, keyless wrapper run."
      >
        <span className="app-chip">Browser model</span>
      </PageHead>

      <Playground />
    </div>
  );
}
