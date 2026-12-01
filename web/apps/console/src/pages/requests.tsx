import { PageHead } from "@/components/app/PageHead";
import { RequestsExplorer } from "@/components/app/RequestsExplorer";
import { simulatedTelemetry } from "@/lib/telemetry";

export default function RequestsPage() {
  const rows = simulatedTelemetry.requests();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Requests"
        lede="Search, filter and sort simulated decisions. Filters are mirrored into the query string so a view can be shared or reloaded."
      >
        <span className="app-chip">{rows.length} records</span>
        <span className="app-chip app-chip--warn">Simulated</span>
      </PageHead>

      <RequestsExplorer rows={rows} />
    </div>
  );
}
