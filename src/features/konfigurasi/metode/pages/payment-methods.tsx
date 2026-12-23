import { useMemo, useState } from "react";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { FaBox, FaCreditCard, FaPlus } from "react-icons/fa6";
import FilterBar from "@/components/Filter/filter-bar";
import FilterSelect from "@/components/Filter/filter-select";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import { dataTableFeatures } from "@/components/data-table/table-features";
import TablePagination from "@/components/data-table/table-pagination";
import MobileFloatingActionButton from "@/components/mobile-floating-action-button";
import { Button } from "@/components/ui/button";
import { getMethodColumns } from "../columns";
import PaymentMethodDetailModal from "../components/payment-method-detail";
import PaymentMethodForm from "../components/payment-method-form";
import usePaymentMethods from "../hooks/use-payment-methods";
import { hasPermission } from "@/features/auth/utils/auth-storage";

export default function PaymentMetodePage() {
  const canCreatePaymentMethod = hasPermission("payment-method.create");
  const canUpdatePaymentMethod = hasPermission("payment-method.update");
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<{
    id: number;
    mode: "detail" | "edit";
  } | null>(null);
  const {
    data,
    meta,
    loading,
    error,
    filters,
    changeFilters,
    resetFilters,
    itemPerPage,
    changeItemPerPage,
    setPage,
    refetch,
  } = usePaymentMethods();

  const currentPage = meta?.current_page ?? 1;
  const lastPage = Math.max(1, meta?.last_page ?? 1);
  const firstRowNumber = meta?.from ?? 1;
  const columns = useMemo(
    () =>
      getMethodColumns((id, mode) => setSelected({ id, mode }), firstRowNumber, canUpdatePaymentMethod),
    [firstRowNumber, canUpdatePaymentMethod],
  );
  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: {
      columnVisibility,
      pagination: { pageIndex: 0, pageSize: itemPerPage },
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  function handleSaved() {
    setCreating(false);
    setSelected(null);
    refetch();
  }

  return (
    <>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <FaCreditCard className="text-emerald-500" aria-hidden="true" />
                <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                  Metode Pembayaran
                </h1>
              </div>
              <p className="ml-6 text-xs text-slate-500 dark:text-slate-400">
                Daftar metode pembayaran
              </p>
            </div>
            <div className="flex w-full items-center gap-3 lg:w-auto">
              <div className="w-full lg:w-96">
                <FilterBar
                  search={filters.search}
                  onSearchChange={(search) => changeFilters({ search })}
                  active={Boolean(filters.type || filters.status)}
                  onReset={resetFilters}
                >
                  <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
                    <FilterSelect
                      label="Tipe"
                      value={filters.type}
                      onChange={(type) => changeFilters({ type })}
                      placeholder="Semua"
                      options={[
                        { value: "cash", label: "Tunai" },
                        { value: "transfer", label: "Transfer" },
                        { value: "debit", label: "Debit" },
                        { value: "credit", label: "Credit" },
                        { value: "fintech", label: "Fintech" },
                        { value: "other", label: "Other" },
                      ]}
                    />
                    <FilterSelect
                      label="Status"
                      value={filters.status}
                      onChange={(status) => changeFilters({ status })}
                      placeholder="Semua"
                      options={[
                        { value: "1", label: "Aktif" },
                        { value: "0", label: "Nonaktif" },
                      ]}
                    />
                  </div>
                </FilterBar>
              </div>
              {canCreatePaymentMethod && <Button
                variant="primer"
                className="hidden xl:inline-flex"
                onClick={() => setCreating(true)}
              >
                <FaPlus />
                Tambah
              </Button>}
            </div>
          </div>

          <div className="shrink-0 border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
            <TablePagination
              leftSlot={<ColumnVisibility table={table} />}
              itemPerPage={itemPerPage}
              setItemPerPage={changeItemPerPage}
              currentPage={currentPage}
              lastPage={lastPage}
              fromPage={meta?.from ?? (data.length ? 1 : 0)}
              toPage={meta?.to ?? data.length}
              totalData={meta?.total ?? data.length}
              onPrev={() => {
                if (!loading && currentPage > 1) setPage(currentPage - 1);
              }}
              onNext={() => {
                if (!loading && currentPage < lastPage)
                  setPage(currentPage + 1);
              }}
            />
          </div>

          {error ? (
            <div className="space-y-2 px-4 py-3">
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
              <Button variant="outline" onClick={refetch}>
                Coba lagi
              </Button>
            </div>
          ) : loading ? (
            <p
              role="status"
              className="px-4 py-8 text-center text-sm text-slate-500"
            >
              Memuat metode pembayaran...
            </p>
          ) : (
            <>
              <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
                <DataTable table={table} cellClassName="px-3 py-2" />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3 md:hidden">
                <MobileDataCard
                  table={table}
                  titleKey="name"
                  titleLabel="Metode Pembayaran"
                  icon={<FaBox className="size-5" aria-hidden="true" />}
                  emptyTitle="Belum ada metode pembayaran"
                  emptyDescription="Metode pembayaran akan ditampilkan di sini."
                />
              </div>
            </>
          )}
        </div>
      </section>
      {canCreatePaymentMethod && <MobileFloatingActionButton
        ariaLabel="Tambah Metode Pembayaran"
        onClick={() => setCreating(true)}
      />}
      {canCreatePaymentMethod && creating && (
        <PaymentMethodForm
          onClose={() => setCreating(false)}
          onSaved={handleSaved}
        />
      )}
      {selected && (selected.mode === "detail" || canUpdatePaymentMethod) && (
        <PaymentMethodDetailModal
          key={selected.id}
          id={selected.id}
          mode={selected.mode}
          onClose={() => setSelected(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
