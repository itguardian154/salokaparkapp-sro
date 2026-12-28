import { useState } from "react";
import type { DateRange } from "react-day-picker";
import useDashboardOverview from "../hooks/use-dashboard-overview";
import OverviewSummary from "./overview-summary";
import OverviewOperations from "./overview-operations";
import OverviewEventOrders from "./overview-event-orders";
import DashboardBackground from "./dashboard-background";

export default function DashboardOverview({ dateRange }: { dateRange: DateRange | undefined }) {
  const [status, setStatus] = useState("all");
  const { data, error, loading, statusOptions } = useDashboardOverview(dateRange, status);

  return (
    <DashboardBackground>
      <OverviewSummary summary={data?.summary} comparison={data?.comparison} />
      <OverviewOperations
        summary={data?.summary}
        groups={data?.groups.items ?? []}
        needs={data?.today_needs ?? []}
        statusOptions={statusOptions}
      />
      <OverviewEventOrders
        data={data?.recent_event_orders ?? []}
        status={status}
        statusOptions={statusOptions}
        onStatusChange={setStatus}
        loading={loading}
        error={error}
      />
    </DashboardBackground>
  );
}
