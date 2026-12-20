import dayjs from "dayjs";
import type { DateRange } from "react-day-picker";
import { overviewDate } from "../data/overview-data";
import OverviewSummary from "./overview-summary";
import OverviewOperations from "./overview-operations";
import OverviewEventOrders from "./overview-event-orders";

export default function DashboardOverview({ dateRange }: { dateRange: DateRange | undefined }) {
  const from = dateRange?.from ? dayjs(dateRange.from).format("YYYY-MM-DD") : null;
  const to = dateRange?.to ? dayjs(dateRange.to).format("YYYY-MM-DD") : from;
  const hasData = (!from || overviewDate >= from) && (!to || overviewDate <= to);

  return (
    <div className="relative isolate min-h-full overflow-hidden bg-gradient-to-br from-slate-100 via-sky-50 to-emerald-50 px-3 py-3 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/40 md:px-4">
      <div aria-hidden="true" className="pointer-events-none absolute -top-36 -right-32 -z-10 h-80 w-3/4 -rotate-12 rounded-[45%] bg-emerald-200/50 dark:bg-emerald-900/30" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-44 -left-32 -z-10 h-80 w-96 rotate-12 rounded-[45%] bg-emerald-200/50 dark:bg-emerald-900/30" />
      <div className="mx-auto max-w-[1600px] space-y-3">
        <OverviewSummary hasData={hasData} />
        <OverviewOperations hasData={hasData} />
        <OverviewEventOrders hasData={hasData} />
      </div>
    </div>
  );
}
