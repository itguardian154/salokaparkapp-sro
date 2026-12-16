import { dataTableFeatures } from "@/components/data-table/table-features";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import TablePagination from "@/components/data-table/table-pagination";
import FilterBar from "@/components/Filter/filter-bar";
import FilterDate from "@/components/Filter/filter-date";
import FilterSearchable from "@/components/Filter/filter-searchable";
import FilterSelect from "@/components/Filter/filter-select";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { CalendarClock } from "lucide-react";
import { useState } from "react";
import { getTicketAdjustmentColumns } from "../../columns";
import { useReschedules } from "../hooks/use-reschedules";
import type { RescheduleRow } from "../types/reschedule";

const columns = getTicketAdjustmentColumns<RescheduleRow>();

export default function ReschedulePage() {
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [openSalesFilter, setOpenSalesFilter] = useState(false);
  const [openGroupFilter, setOpenGroupFilter] = useState(false);
  const [salesSearch, setSalesSearch] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const {
    data,
    search,
    filters,
    hasFilters,
    salesOptions,
    groupOptions,
    statusOptions,
    pageSize,
    currentPage,
    lastPage,
    fromPage,
    toPage,
    total,
    setPage,
    setPageSize,
    setSearch,
    setFilter,
    resetFilters,
  } = useReschedules();

  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber: fromPage },
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock
              className="size-6 shrink-0 text-emerald-500"
              aria-hidden="true"
            />
            <h1 className="text-lg font-bold text-slate-800 dark:text-white">
              Reschedule
            </h1>
          </div>
          <p className="ml-8 text-xs text-slate-500 dark:text-slate-400">
            Daftar pengajuan reschedule dengan data contoh
          </p>
        </div>
        <div className="w-full lg:w-96">
          <FilterBar
            search={search}
            onSearchChange={setSearch}
            placeholder="Cari ID, sales, atau grup..."
            active={hasFilters}
            filterPanelClassName="w-72 max-w-[calc(100vw-2rem)] sm:w-[34rem]"
            onReset={() => {
              resetFilters();
              setSalesSearch("");
              setGroupSearch("");
            }}
          >
            <div className="grid gap-4 pb-3 sm:grid-cols-2">
              <FilterSearchable
                label="Sales"
                open={openSalesFilter}
                onOpenChange={setOpenSalesFilter}
                search={salesSearch}
                onSearchChange={setSalesSearch}
                placeholder="Semua"
                selectedLabel={filters.sales}
                selectedKey={filters.sales}
                emptyText="Sales tidak ditemukan."
                items={salesOptions.filter((name) =>
                  name.toLowerCase().includes(salesSearch.trim().toLowerCase()),
                )}
                getKey={(name) => name}
                renderItem={(name) => name}
                onSelect={(item) => {
                  setFilter("sales", item ?? "");
                  setSalesSearch("");
                  setOpenSalesFilter(false);
                }}
              />
              <FilterSearchable
                label="Grup"
                open={openGroupFilter}
                onOpenChange={setOpenGroupFilter}
                search={groupSearch}
                onSearchChange={setGroupSearch}
                placeholder="Semua"
                selectedLabel={filters.group}
                selectedKey={filters.group}
                emptyText="Grup tidak ditemukan."
                items={groupOptions.filter((name) =>
                  name.toLowerCase().includes(groupSearch.trim().toLowerCase()),
                )}
                getKey={(name) => name}
                renderItem={(name) => name}
                onSelect={(item) => {
                  setFilter("group", item ?? "");
                  setGroupSearch("");
                  setOpenGroupFilter(false);
                }}
              />
              <FilterDate
                label="Kedatangan"
                value={filters.arrivalDate}
                useRange
                onChange={(range) => setFilter("arrivalDate", range)}
              />
              <FilterSelect
                label="Status"
                value={filters.status}
                onChange={(status) => setFilter("status", status)}
                placeholder="Semua"
                options={statusOptions}
              />
            </div>
          </FilterBar>
        </div>
      </div>

      <div className="border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
        <TablePagination
          leftSlot={<ColumnVisibility table={table} />}
          itemPerPage={pageSize}
          setItemPerPage={setPageSize}
          currentPage={currentPage}
          lastPage={lastPage}
          fromPage={fromPage}
          toPage={toPage}
          totalData={total}
          onPrev={() => setPage(currentPage - 1)}
          onNext={() => setPage(currentPage + 1)}
        />
      </div>
      <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
        {data.length ? (
          <DataTable table={table} cellClassName="px-3 py-2" />
        ) : (
          <p role="status" className="px-5 py-8 text-center text-sm text-slate-500">
            Tidak ada reschedule yang cocok. Coba ubah pencarian atau filter.
          </p>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 md:hidden">
        <MobileDataCard
          table={table}
          titleKey="referenceNumber"
          titleLabel="Reschedule"
          emptyTitle="Tidak ada reschedule yang cocok"
          emptyDescription="Coba ubah pencarian atau filter."
        />
      </div>
    </section>
  );
}
