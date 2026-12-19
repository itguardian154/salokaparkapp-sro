import FilterBar from "@/components/Filter/filter-bar";
import FilterSearchable from "@/components/Filter/filter-searchable";
import FilterSelect from "@/components/Filter/filter-select";
import DateRangePicker from "@/components/date-range-picker";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import { dataTableFeatures } from "@/components/data-table/table-features";
import TablePagination from "@/components/data-table/table-pagination";
import useCustomer from "@/features/customers/hooks/use-customer";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { CalendarClock } from "lucide-react";
import { useMemo, useState } from "react";
import { useErrorToast } from "../../hooks/use-error-toast";
import { getRescheduleColumns, rescheduleNumberHeader, type RescheduleRow } from "../columns";
import { useReschedules } from "../hooks/use-reschedules";

const statusOptions = [
  { value: "draft", label: "Draf" },
  { value: "waiting_for_reschedule", label: "Menunggu Persetujuan" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

export default function ReschedulePage() {
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const [openGroupFilter, setOpenGroupFilter] = useState(false);
  const {
    dataCustomer,
    searchData: groupSearch,
    setSearchData: setGroupSearch,
    loadingData: groupLoading,
    error: groupError,
  } = useCustomer({ enabled: openGroupFilter });
  const {
    response,
    arrivalDates,
    error,
    loading,
    pageSize,
    search,
    status,
    group,
    arrivalDateRange,
    rescheduleDateRange,
    hasFilters,
    setPage,
    setPageSize,
    setSearch,
    setStatus,
    setGroup,
    setArrivalDateRange,
    setRescheduleDateRange,
    resetFilters,
  } = useReschedules();
  useErrorToast(error);
  const data = useMemo<RescheduleRow[]>(
    () =>
      (response?.data ?? []).map((reschedule) => ({
        id: reschedule.id,
        referenceNumber: reschedule.reschedule_number,
        groupName: reschedule.sales_order?.customer_name ?? null,
        arrivalDate: reschedule.sales_order?.arrival_date || arrivalDates[reschedule.sales_order_id] || null,
        rescheduleDate: reschedule.requested_date,
        ticketCount: reschedule.tickets_count ?? null,
        status: reschedule.status_label || reschedule.status,
      })),
    [response, arrivalDates],
  );
  const meta = response?.meta;
  const firstRowNumber = meta?.from ?? 1;
  const columns = useMemo(() => getRescheduleColumns(firstRowNumber), [firstRowNumber]);

  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber },
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasQuery = Boolean(search.trim() || hasFilters);
  const emptyTitle = hasQuery ? "Tidak ada reschedule yang cocok" : "Belum ada pengajuan reschedule";
  const emptyDescription = hasQuery ? "Coba ubah pencarian atau filter." : "";
  const showMobileCards = !loading && !error;

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <CalendarClock className="size-6 shrink-0 text-emerald-500" aria-hidden="true" />
          <h1 className="text-lg font-bold text-slate-800 dark:text-white">Reschedule</h1>
        </div>
        <div className="w-full lg:w-96">
          <FilterBar
            search={search}
            onSearchChange={setSearch}
            placeholder="Cari data disini..."
            active={hasFilters}
            filterPanelClassName="w-80 max-w-[calc(100vw-2rem)] sm:w-[34rem]"
            onReset={() => {
              resetFilters();
              setGroupSearch("");
            }}
          >
            <div className="grid gap-4 pb-3 sm:grid-cols-2">
              <FilterSearchable
                label="Grup"
                open={openGroupFilter}
                onOpenChange={setOpenGroupFilter}
                search={groupSearch}
                onSearchChange={setGroupSearch}
                placeholder="Semua"
                selectedLabel={group?.name}
                selectedKey={group?.id}
                emptyText={groupLoading ? "Memuat grup..." : (groupError ?? "Grup tidak ditemukan.")}
                items={dataCustomer}
                getKey={(item) => String(item.id)}
                renderItem={(item) => item.name}
                onSelect={(item) => {
                  setGroup(item ? { id: String(item.id), name: item.name } : null);
                  setGroupSearch("");
                  setOpenGroupFilter(false);
                }}
              />
              <FilterSelect
                label="Status"
                value={status}
                onChange={setStatus}
                placeholder="Semua"
                options={statusOptions}
              />
              <div className="space-y-2">
                <label htmlFor="reschedule-date-range-filter" className="text-xs font-medium text-slate-500 dark:text-slate-200">
                  Tanggal Reschedule
                </label>
                <DateRangePicker
                  id="reschedule-date-range-filter"
                  value={rescheduleDateRange}
                  onChange={setRescheduleDateRange}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="reschedule-arrival-date-range-filter" className="text-xs font-medium text-slate-500 dark:text-slate-200">
                  Tanggal Kedatangan
                </label>
                <DateRangePicker
                  id="reschedule-arrival-date-range-filter"
                  value={arrivalDateRange}
                  onChange={setArrivalDateRange}
                />
              </div>
            </div>
          </FilterBar>
        </div>
      </div>

      {meta && (
        <div className="border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
          <TablePagination
            leftSlot={<ColumnVisibility table={table} />}
            itemPerPage={pageSize}
            setItemPerPage={setPageSize}
            currentPage={meta.current_page}
            lastPage={meta.last_page}
            fromPage={meta.from ?? 0}
            toPage={meta.to ?? 0}
            totalData={meta.total}
            onPrev={() => setPage(meta.current_page - 1)}
            onNext={() => setPage(meta.current_page + 1)}
          />
        </div>
      )}

      <div className={`min-h-0 min-w-0 flex-1 flex-col ${showMobileCards ? "hidden md:flex" : "flex"}`}>
        <DataTable
          table={table}
          loading={loading}
          cellClassName="px-3 py-2"
          containerClassName="max-md:min-w-max"
        />
      </div>
      {showMobileCards && (
        <div className="min-h-0 flex-1 overflow-y-auto p-3 md:hidden">
          <MobileDataCard
            table={table}
            titleKey="referenceNumber"
            titleLabel={rescheduleNumberHeader}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
          />
        </div>
      )}
    </section>
  );
}
