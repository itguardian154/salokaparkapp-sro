import { Tabs } from "@base-ui/react/tabs";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import DateRangePicker from "@/components/date-range-picker";
import DashboardOverview from "../components/dashboard-overview";

const tabClassName = `
  flex min-h-9 min-w-0 items-center justify-center rounded-lg
  px-2 py-1 text-center text-xs font-medium leading-tight
  text-slate-600 transition-all duration-200

  hover:bg-white/80 hover:text-slate-900

  data-active:bg-primer-80
  data-active:font-semibold
  data-active:text-white
  data-active:shadow-sm

  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-primer-80

  sm:min-h-8 sm:px-4 sm:text-[13px]

  dark:text-slate-400
  dark:hover:bg-slate-700/70
  dark:hover:text-white
  dark:data-active:bg-primer-40
  dark:data-active:text-slate-950
  dark:focus-visible:outline-primer-40
`;

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const today = new Date();
    return { from: today, to: today };
  });

  return (
    <div className="-mx-4 -mt-4 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50/70 dark:bg-slate-950">
      <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-700 dark:bg-slate-900 md:px-5">
          <Tabs.List
            aria-label="Dashboard"
            className="grid w-full grid-cols-3 gap-0.5 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 sm:flex sm:w-fit dark:border-slate-700 dark:bg-slate-800/80 "
          >
            <Tabs.Tab value="overview" className={tabClassName}>
              Overview
            </Tabs.Tab>

            <Tabs.Tab value="sales" className={tabClassName}>
              Sales
            </Tabs.Tab>

            <Tabs.Tab value="finance" className={tabClassName}>
              Finance
            </Tabs.Tab>
          </Tabs.List>

          {activeTab === "overview" && (
            <div className="w-full sm:w-64 [&_button]:h-9">
              <DateRangePicker value={dateRange} onChange={setDateRange} />
            </div>
          )}
        </header>
        <Tabs.Panel value="overview" className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <DashboardOverview dateRange={dateRange} />
        </Tabs.Panel>
        <Tabs.Panel value="sales" />
        <Tabs.Panel value="finance" />
      </Tabs.Root>
    </div>
  );
}
