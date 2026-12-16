import { dataTableFeatures } from "@/components/data-table/table-features";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import TablePagination from "@/components/data-table/table-pagination";
import FilterBar from "@/components/Filter/filter-bar";
import FilterDate, { type FilterDateValue } from "@/components/Filter/filter-date";
import FilterSearchable from "@/components/Filter/filter-searchable";
import FilterSelect from "@/components/Filter/filter-select";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import useCustomer from "@/features/customers/hooks/use-customer";
import { useKaryawan } from "@/features/karyawan/hooks/use-karyawan";
import { formatTanggal } from "@/lib/utils";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { RiRefund2Line } from "react-icons/ri";
import { getTicketAdjustmentColumns } from "../../columns";
import type { TicketAdjustmentRow } from "../../types";
import { useRefunds } from "../hooks/use-refunds";

export default function RefundPage() {
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [selectedRefund, setSelectedRefund] =
    useState<TicketAdjustmentRow | null>(null);
  const [openSalesFilter, setOpenSalesFilter] = useState(false);
  const [openGroupFilter, setOpenGroupFilter] = useState(false);
  const [arrivalDate, setArrivalDate] = useState<FilterDateValue>(null);
  const {
    karyawan,
    searchKaryawan,
    setSearchKaryawan,
    loading: salesLoading,
    error: salesError,
  } = useKaryawan();
  const salesEmployees = karyawan.filter((employee) => employee.id_departemen === "DP008");
  const {
    dataCustomer,
    searchData: groupSearch,
    setSearchData: setGroupSearch,
    loadingData: groupLoading,
    error: groupError,
  } = useCustomer({ enabled: openGroupFilter });
  const {
    response,
    error,
    loading,
    pageSize,
    search,
    sales,
    group,
    status,
    hasFilters,
    statusOptions,
    setPage,
    setPageSize,
    setSearch,
    setSales,
    setGroup,
    setArrivalDateRange,
    setStatus,
    resetFilters,
    refetch,
  } = useRefunds();

  const data = useMemo<TicketAdjustmentRow[]>(
    () =>
      (response?.data ?? []).map((refund) => ({
        id: refund.id,
        referenceNumber: refund.refund_number,
        salesPerson:
          refund.sales_order?.sales_person_name ??
          refund.sales_order?.sales_person?.name ??
          null,
        groupName: refund.sales_order?.customer_name ?? null,
        arrivalDate: refund.sales_order?.arrival_date ?? null,
        type: refund.sales_order?.booking_type ?? null,
        amount: refund.refund_amount,
        status: refund.status,
      })),
    [response],
  );

  const columns = useMemo(() => getTicketAdjustmentColumns(setSelectedRefund), []);
  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber: response?.meta?.from },
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const meta = response?.meta;

  return (
    <>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <RiRefund2Line
                className="size-6 shrink-0 text-emerald-500"
                aria-hidden="true"
              />
              <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                Refund
              </h1>
            </div>
            <p className="ml-8 text-xs text-slate-500 dark:text-slate-400">
              Daftar Refund
            </p>
          </div>
          <div className="w-full lg:w-96">
            <FilterBar
              search={search}
              onSearchChange={setSearch}
              placeholder="Cari refund..."
              active={hasFilters}
              filterPanelClassName="w-72 max-w-[calc(100vw-2rem)] sm:w-[34rem]"
              onReset={() => {
                resetFilters();
                setArrivalDate(null);
                setSearchKaryawan("");
                setGroupSearch("");
              }}
            >
              <div className="grid gap-4 pb-3 sm:grid-cols-2">
                <FilterSearchable
                  label="Sales"
                  open={openSalesFilter}
                  onOpenChange={setOpenSalesFilter}
                  search={searchKaryawan}
                  onSearchChange={setSearchKaryawan}
                  placeholder="Semua"
                  selectedLabel={sales?.name}
                  selectedKey={sales?.id}
                  emptyText={
                    salesLoading ? "Memuat sales..." : (salesError ?? "Sales tidak ditemukan.")
                  }
                  items={salesEmployees}
                  getKey={(item) => item.id_absen}
                  renderItem={(item) => item.name}
                  onSelect={(item) => {
                    setSales(item ? { id: item.id_absen, name: item.name } : null);
                    setSearchKaryawan("");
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
                  selectedLabel={group?.name}
                  selectedKey={group?.id}
                  emptyText={
                    groupLoading ? "Memuat grup..." : (groupError ?? "Grup tidak ditemukan.")
                  }
                  items={dataCustomer}
                  getKey={(item) => String(item.id)}
                  renderItem={(item) => item.name}
                  onSelect={(item) => {
                    setGroup(item ? { id: String(item.id), name: item.name } : null);
                    setGroupSearch("");
                    setOpenGroupFilter(false);
                  }}
                />
                <FilterDate
                  label="Kedatangan"
                  value={arrivalDate}
                  useRange
                  onChange={(range) => {
                    setArrivalDate(range);
                    if (range?.startDate && range.endDate) {
                      setArrivalDateRange(
                        formatTanggal(range.startDate, "YYYY-MM-DD"),
                        formatTanggal(range.endDate, "YYYY-MM-DD"),
                      );
                    } else {
                      setArrivalDateRange("", "");
                    }
                  }}
                />
                <FilterSelect
                  label="Status"
                  value={status}
                  onChange={setStatus}
                  placeholder="Semua"
                  options={statusOptions.map((value) => ({
                    value,
                    label: value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase()),
                  }))}
                />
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

        {error ? (
          <div className="flex flex-wrap items-center gap-3 px-5 py-4">
            <p role="alert" className="text-sm text-red-600">{error}</p>
            <Button type="button" variant="outline" size="sm" onClick={refetch}>
              Coba Lagi
            </Button>
          </div>
        ) : loading ? (
          <p role="status" className="px-5 py-8 text-center text-sm text-slate-500">
            Memuat data refund...
          </p>
        ) : (
          <>
            <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
              <DataTable table={table} cellClassName="px-3 py-2" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 md:hidden">
              <MobileDataCard
                table={table}
                titleKey="referenceNumber"
                titleLabel="Refund"
                emptyTitle="Belum ada data refund"
                emptyDescription={search.trim() || hasFilters ? "Coba ubah pencarian atau filter." : ""}
              />
            </div>
          </>
        )}
      </section>

      <Dialog
        open={selectedRefund !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRefund(null);
        }}
      >
        <DialogContent>
          <DialogHeader className="flex-row items-center gap-3 pr-7">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Upload className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <DialogTitle>Upload Bukti Bayar</DialogTitle>
              <DialogDescription>Refund {selectedRefund?.referenceNumber}</DialogDescription>
            </div>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="refund-proof">File bukti bayar</FieldLabel>
            <Input
              id="refund-proof"
              type="file"
              aria-describedby="refund-proof-status"
              className="file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:font-medium file:text-emerald-800 dark:file:bg-emerald-500/15 dark:file:text-emerald-200"
            />
            <p id="refund-proof-status" className="text-sm text-muted-foreground">
              Pengiriman bukti bayar belum tersedia.
            </p>
          </Field>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Tutup
            </DialogClose>
            <Button type="button" variant="success" disabled>
              <Upload aria-hidden="true" />
              Upload Bukti Bayar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
