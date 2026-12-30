import { Tabs } from "@base-ui/react/tabs";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { ClipboardList, Utensils } from "lucide-react";
import { useMemo, useState } from "react";
import { getEventOrderColumns } from "../columns";
import EventOrderFnb from "../components/event-order-fnb";
import useEventOrders from "../hooks/use-event-orders";
import EventOrderFilterBar from "../components/event-order-filters";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { FaBox, FaNetworkWired } from "react-icons/fa6";
import TablePagination from "@/components/data-table/table-pagination";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";

const tabClassName = `
  flex min-h-9 min-w-0 items-center justify-center gap-2 rounded-lg px-2 py-1
  text-center text-xs leading-tight font-medium text-slate-600 transition-colors
  hover:bg-white/80 hover:text-slate-900
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primer-80
  data-active:bg-primer-80 data-active:font-semibold data-active:text-white data-active:shadow-sm
  sm:min-h-8 sm:px-4 sm:text-[13px]
  dark:text-slate-400 dark:hover:bg-slate-700/70 dark:hover:text-white
  dark:focus-visible:outline-primer-40 dark:data-active:bg-primer-40 dark:data-active:text-slate-950
`;

const panelClassName = "min-h-0 min-w-0 flex-1 px-4 pt-4 not-[hidden]:flex";

export default function EventOrderPage() {
  const departmentId =
    sessionStorage.getItem("idDepartemen") ?? localStorage.getItem("idDepartemen");
  const subDepartmentId = localStorage.getItem("id_sub_dept");
  const showTabs =
    departmentId === "DP005" ||
    (departmentId === "DP009" && subDepartmentId === "DS046");
  const orders = useEventOrders();
  const eventOrderList = (
    <EventOrderList orders={orders} departmentId={departmentId} />
  );

  if (!showTabs) {
    return eventOrderList;
  }

  return (
    <Tabs.Root defaultValue="event-order" className="-mx-4 -mt-4 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50/70 dark:bg-slate-950">
      <header className="flex shrink-0 items-center border-b border-slate-200/70 bg-gradient-to-br from-slate-100 via-sky-50 to-emerald-50 px-4 py-2 dark:border-slate-700 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/40 md:px-5">
        <Tabs.List
          aria-label="Event Order"
          className="grid w-full grid-cols-2 gap-0.5 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 sm:flex sm:w-fit dark:border-slate-700 dark:bg-slate-800/80"
        >
          <Tabs.Tab value="event-order" className={tabClassName}>
            <ClipboardList size={16} className="shrink-0" aria-hidden="true" />
            Event Order
          </Tabs.Tab>
          <Tabs.Tab value="fnb" className={tabClassName}>
            <Utensils size={16} className="shrink-0" aria-hidden="true" />
            FNB
          </Tabs.Tab>
        </Tabs.List>
      </header>

      <Tabs.Panel value="event-order" keepMounted className={panelClassName}>
        {eventOrderList}
      </Tabs.Panel>
      <Tabs.Panel value="fnb" keepMounted className={panelClassName}>
        <EventOrderFnb orders={orders} />
      </Tabs.Panel>
    </Tabs.Root>
  );
}

function EventOrderList({
  orders,
  departmentId,
}: {
  orders: ReturnType<typeof useEventOrders>;
  departmentId: string | null;
}) {
  const columns = useMemo(() => getEventOrderColumns(departmentId), [departmentId]);
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const {
    rows,
    loadingData,
    error,
    filters,
    updateFilters,
    resetFilters,
    itemPerPage,
    setItemPerPage,
    currentPage,
    lastPage,
    fromPage,
    toPage,
    totalData,
    handlePrevPage,
    handleNextPage,
  } = orders;

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    manualPagination: true,
    meta: { firstRowNumber: fromPage },
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FaNetworkWired className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                Event Order
              </h1>
            </div>
            <p className="ml-6 text-xs text-slate-500 dark:text-slate-400">
              Daftar event order per departemen
            </p>
          </div>
          <div className="w-full lg:w-96">
            <EventOrderFilterBar
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </div>
        </div>

        <div className="border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
          <TablePagination
            leftSlot={<ColumnVisibility table={table} />}
            itemPerPage={itemPerPage}
            setItemPerPage={setItemPerPage}
            currentPage={currentPage}
            lastPage={lastPage}
            fromPage={fromPage}
            toPage={toPage}
            totalData={totalData}
            onPrev={handlePrevPage}
            onNext={handleNextPage}
          />
        </div>

        {error ? (
          <p role="alert" className="px-4 py-3 text-sm text-red-600">
            {error}
          </p>
        ) : loadingData ? (
          <p role="status" className="px-4 py-8 text-center text-sm text-slate-500">
            Memuat data event order...
          </p>
        ) : (
          <>
            <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
              <DataTable table={table} cellClassName="px-3 py-2" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700 md:hidden">
              <MobileDataCard
                table={table}
                titleLabel="Event Order"
                icon={<FaBox className="h-5 w-5" aria-hidden="true" />}
                emptyTitle="Belum ada data event order"
                emptyDescription="Data event order akan ditampilkan di sini."
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
