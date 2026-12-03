import { dataTableFeatures } from "@/components/data-table/table-features";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import TablePagination from "@/components/data-table/table-pagination";
import FilterBar from "@/components/Filter/filter-bar";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { FaMoneyBillTransfer } from "react-icons/fa6";
import { getTicketAdjustmentColumns } from "../../columns";
import type { TicketAdjustmentRow } from "../../types";
import { useRefunds } from "../hooks/use-refunds";

export default function RefundPage() {
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [selectedRefund, setSelectedRefund] =
    useState<TicketAdjustmentRow | null>(null);
  const [statusInput, setStatusInput] = useState("");
  const {
    response,
    error,
    loading,
    pageSize,
    search,
    status,
    statusOptions,
    setPage,
    setPageSize,
    setSearch,
    setStatus,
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
              <FaMoneyBillTransfer className="size-4 text-emerald-500" aria-hidden="true" />
              <h1 className="text-lg font-bold text-slate-800 dark:text-white">Refund</h1>
            </div>
            <p className="ml-6 text-xs text-slate-500 dark:text-slate-400">
              Daftar pengajuan refund
            </p>
          </div>
          <div className="w-full lg:w-96">
            <FilterBar
              search={search}
              onSearchChange={setSearch}
              placeholder="Cari refund..."
              active={Boolean(status)}
              filterPanelClassName="w-72 max-w-[calc(100vw-2rem)] sm:w-80"
            >
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const nextStatus = statusInput.trim();
                  setStatusInput(nextStatus);
                  setStatus(nextStatus);
                }}
              >
                <Field>
                  <FieldLabel htmlFor="refund-filter-status">Status</FieldLabel>
                  <Input
                    id="refund-filter-status"
                    list="refund-status-options"
                    value={statusInput}
                    placeholder="Semua status"
                    onChange={(event) => setStatusInput(event.target.value)}
                  />
                  <datalist id="refund-status-options">
                    {statusOptions.map((option) => <option key={option} value={option} />)}
                  </datalist>
                </Field>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStatusInput("");
                      setStatus("");
                    }}
                  >
                    Reset
                  </Button>
                  <Button type="submit" variant="primer" size="sm">Terapkan</Button>
                </div>
              </form>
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
                emptyDescription={search.trim() || status ? "Coba ubah pencarian atau filter." : ""}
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
          <DialogHeader>
            <DialogTitle>Upload Bukti Bayar</DialogTitle>
            <DialogDescription>Refund {selectedRefund?.referenceNumber}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label htmlFor="refund-proof">File bukti bayar</label>
            <Input id="refund-proof" type="file" aria-describedby="refund-proof-status" />
            <p id="refund-proof-status" className="text-sm text-muted-foreground">
              Pengiriman bukti bayar belum tersedia.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="primer" disabled>Upload</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
