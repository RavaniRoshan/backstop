import { PageHead } from "@/components/app/PageHead";
import { RequestsExplorer } from "@/components/app/RequestsExplorer";
import { telemetry } from "@/lib/telemetry";

export default function RequestsPage() {
  const rows = telemetry.requests();

  return (
    <div className="app-page">
      <PageHead
        eyebrow="Observe"
        title="Requests"
        lede="Search, filter and sort enforcement decisions. Filters are mirrored into the query string so a view can be shared or reloaded."
      >
        <span className="app-chip">{rows.length} records</span>
      </PageHead>

      <RequestsExplorer rows={rows} />
    </div>
  );
}
