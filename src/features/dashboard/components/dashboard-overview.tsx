import dayjs from "dayjs";
import type { DateRange } from "react-day-picker";
import { overviewDate } from "../data/overview-data";
import OverviewSummary from "./overview-summary";
import OverviewOperations from "./overview-operations";
import OverviewEventOrders from "./overview-event-orders";
import DashboardBackground from "./dashboard-background";

export default function DashboardOverview({ dateRange }: { dateRange: DateRange | undefined }) {
  const from = dateRange?.from ? dayjs(dateRange.from).format("YYYY-MM-DD") : null;
  const to = dateRange?.to ? dayjs(dateRange.to).format("YYYY-MM-DD") : from;
  const hasData = (!from || overviewDate >= from) && (!to || overviewDate <= to);

  return (
    <DashboardBackground>
      <OverviewSummary hasData={hasData} />
      <OverviewOperations hasData={hasData} />
      <OverviewEventOrders hasData={hasData} />
    </DashboardBackground>
  );
}
