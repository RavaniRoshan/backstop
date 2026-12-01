import { Rehearsal } from "@/scenes/Rehearsal";

export function ScenarioCard({
  label,
  steps,
}: {
  label: string;
  steps: string[];
}) {
  return <Rehearsal label={label} steps={steps} />;
}
