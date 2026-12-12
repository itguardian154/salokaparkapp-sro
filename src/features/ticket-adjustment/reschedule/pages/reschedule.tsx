import FilterBar from "@/components/Filter/filter-bar";
import FilterSelect from "@/components/Filter/filter-select";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import { dataTableFeatures } from "@/components/data-table/table-features";
import TablePagination from "@/components/data-table/table-pagination";
import { formatTanggal } from "@/lib/utils";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { CalendarClock } from "lucide-react";
import { useMemo, useState } from "react";
import { getTicketAdjustmentColumns } from "../../columns";
import { useErrorToast } from "../../hooks/use-error-toast";
import type { TicketAdjustmentRow } from "../../types";
import { useRescheduleArrivalDates } from "../hooks/use-reschedule-arrival-dates";
import { useReschedules } from "../hooks/use-reschedules";

const referenceHeader = "Nomor Reschedule";

type RescheduleRow = TicketAdjustmentRow & {
  ticketCount: number | null;
  rescheduleDate: string;
};

const statusOptions = [
  { value: "draft", label: "Draf" },
  { value: "waiting_for_reschedule", label: "Menunggu Persetujuan" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

export default function ReschedulePage() {
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const {
    response,
    error,
    loading,
    pageSize,
    search,
    status,
    setPage,
    setPageSize,
    setSearch,
    setStatus,
  } = useReschedules();
  useErrorToast(error);
  const arrivalDates = useRescheduleArrivalDates(response?.data);
  const data = useMemo<RescheduleRow[]>(
    () =>
      (response?.data ?? []).map((reschedule) => ({
        id: reschedule.id,
        referenceNumber: reschedule.reschedule_number,
        salesPerson: null,
        groupName: reschedule.sales_order?.customer_name ?? null,
        arrivalDate: reschedule.sales_order?.arrival_date || arrivalDates[reschedule.sales_order_id] || null,
        rescheduleDate: reschedule.requested_date,
        ticketCount: reschedule.tickets_count ?? null,
        type: null,
        amount: null,
        status: reschedule.status_label || reschedule.status,
      })),
    [response, arrivalDates],
  );
  const meta = response?.meta;
  const firstRowNumber = meta?.from ?? 1;
  const columns = useMemo(
    () => getTicketAdjustmentColumns<RescheduleRow>({
      referenceHeader,
      getReferenceLink: (row) => ({ to: `detail/${row.id}` }),
      firstRowNumber,
      arrivalColumns: [
        { accessorKey: "ticketCount", header: "Qty Ticket Reschedule", cell: ({ row }) => row.original.ticketCount ?? "-" },
        { accessorKey: "arrivalDate", header: "Tanggal Kedatangan", cell: ({ row }) => formatTanggal(row.original.arrivalDate) },
        { accessorKey: "rescheduleDate", header: "Tanggal Reschedule", cell: ({ row }) => formatTanggal(row.original.rescheduleDate) },
      ],
    }),
    [firstRowNumber],
  );

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasQuery = Boolean(search.trim() || status);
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
            placeholder="Cari reschedule..."
            active={Boolean(status)}
            filterPanelClassName="w-72 max-w-[calc(100vw-2rem)]"
            onReset={() => setStatus("")}
          >
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              placeholder="Semua"
              options={statusOptions}
            />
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
          emptyState={error ? null : undefined}
          cellClassName="px-3 py-2"
          containerClassName="max-md:min-w-max"
        />
      </div>
      {showMobileCards && (
        <div className="min-h-0 flex-1 overflow-y-auto p-3 md:hidden">
          <MobileDataCard
            table={table}
            titleKey="referenceNumber"
            titleLabel={referenceHeader}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
          />
        </div>
      )}
    </section>
  );
}
