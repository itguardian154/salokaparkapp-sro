import FilterBar from "@/components/Filter/filter-bar";
import FilterSearchable from "@/components/Filter/filter-searchable";
import FilterSelect from "@/components/Filter/filter-select";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import { dataTableFeatures } from "@/components/data-table/table-features";
import TablePagination from "@/components/data-table/table-pagination";
import useCustomer from "@/features/customers/hooks/use-customer";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { getTicketAdjustmentColumns } from "../../columns";
import { useErrorToast } from "../../hooks/use-error-toast";
import type { TicketAdjustmentRow } from "../../types";
import { useDeposits } from "../hooks/use-deposit";

const referenceHeader = "Nomor Deposit";

export default function DepositPage() {
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const [openCustomerFilter, setOpenCustomerFilter] = useState(false);
  const {
    dataCustomer,
    searchData: customerSearch,
    setSearchData: setCustomerSearch,
    loadingData: customerLoading,
    error: customerError,
  } = useCustomer({ enabled: openCustomerFilter });
  const {
    response, error, loading, search, status, customer, statusOptions, pageSize,
    setPage, setPageSize, setSearch, setStatus, setCustomer, resetFilters,
  } = useDeposits();
  useErrorToast(error);
  const data = useMemo<TicketAdjustmentRow[]>(
    () => (response?.data ?? []).map((deposit) => ({
      id: deposit.id,
      referenceNumber: deposit.deposit_number,
      salesPerson: null,
      groupName: deposit.customer_name || deposit.partner_name || null,
      arrivalDate: null,
      type: null,
      amount: deposit.balance,
      status: deposit.status,
    })),
    [response],
  );
  const meta = response?.meta;
  const firstRowNumber = meta?.from ?? 1;
  const columns = useMemo(
    () => getTicketAdjustmentColumns({
      referenceHeader,
      getReferenceLink: (row) => ({ to: `detail/${row.id}` }),
      firstRowNumber,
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

  const hasFilters = Boolean(customer || status);
  const hasQuery = Boolean(search.trim() || hasFilters);
  const emptyTitle = hasQuery ? "Tidak ada deposit yang cocok" : "Belum ada deposit";
  const emptyDescription = hasQuery ? "Coba ubah pencarian atau filter." : "";
  const showMobileCards = !loading && !error;

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="size-6 shrink-0 text-emerald-500" aria-hidden="true" />
          <h1 className="text-lg font-bold text-slate-800 dark:text-white">Deposit</h1>
        </div>
        <div className="w-full lg:w-96">
          <FilterBar
            search={search}
            onSearchChange={setSearch}
            placeholder="Cari nomor deposit atau pelanggan..."
            active={hasFilters}
            filterPanelClassName="w-72 max-w-[calc(100vw-2rem)] sm:w-[34rem]"
            onReset={() => {
              resetFilters();
              setCustomerSearch("");
            }}
          >
            <div className="grid gap-4 pb-3 sm:grid-cols-2">
              <FilterSearchable
                label="Pelanggan"
                open={openCustomerFilter}
                onOpenChange={setOpenCustomerFilter}
                search={customerSearch}
                onSearchChange={setCustomerSearch}
                placeholder="Semua"
                selectedLabel={customer?.name}
                selectedKey={customer?.id}
                emptyText={customerLoading ? "Memuat pelanggan..." : customerError ?? "Pelanggan tidak ditemukan."}
                items={dataCustomer}
                getKey={(item) => String(item.id)}
                renderItem={(item) => item.name}
                onSelect={(item) => {
                  setCustomer(item ? { id: String(item.id), name: item.name } : null);
                  setCustomerSearch("");
                  setOpenCustomerFilter(false);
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
