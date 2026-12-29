import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { getEventOrderColumns } from "../columns";
import useEventOrders from "../hooks/use-event-orders";
import EventOrderFilterBar from "../components/event-order-filters";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { FaBox, FaNetworkWired } from "react-icons/fa6";
import TablePagination from "@/components/data-table/table-pagination";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";

export default function EventOrderPage() {
  const departmentId =
    sessionStorage.getItem("idDepartemen") ?? localStorage.getItem("idDepartemen");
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
  } = useEventOrders();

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
              <FaNetworkWired className="text-emerald-500" aria-hidden="true" />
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
