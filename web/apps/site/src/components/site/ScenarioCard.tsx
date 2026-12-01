export function ScenarioCard({
  label,
  steps,
}: {
  label: string;
  steps: string[];
}) {
  return (
    <aside className="scenario-card">
      <p className="scenario-label">{label}</p>
      <ol className="scenario-steps">
        {steps.map((step, index) => (
          <li key={step}>
            <span className="scenario-index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <p>{step}</p>
          </li>
        ))}
      </ol>
    </aside>
  );
}
