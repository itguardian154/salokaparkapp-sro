import FilterBar from "@/components/Filter/filter-bar";
import FilterSearchable from "@/components/Filter/filter-searchable";
import FilterSelect from "@/components/Filter/filter-select";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import { dataTableFeatures } from "@/components/data-table/table-features";
import useCustomer from "@/features/customers/hooks/use-customer";
import type { CustomerRecord } from "@/features/customers/types/customer";
import useOptionAgent from "@/features/master/master-agen/hooks/use-option-agen";
import type { OptionAgent } from "@/features/master/master-agen/types/master-agen";
import TablePagination from "@/components/data-table/table-pagination";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { useErrorToast } from "../../hooks/use-error-toast";
import { depositNumberHeader, getDepositColumns } from "../columns";
import { useDeposits } from "../hooks/use-deposit";

export default function DepositPage() {
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const [openCustomerFilter, setOpenCustomerFilter] = useState(false);
  const [openPartnerFilter, setOpenPartnerFilter] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [selectedPartner, setSelectedPartner] = useState<OptionAgent | null>(null);
  const {
    dataCustomer, searchData: customerSearch, setSearchData: setCustomerSearch,
    loadingData: customerLoading, error: customerError,
  } = useCustomer({ enabled: openCustomerFilter });
  const {
    optionAgents, search: partnerSearch, setSearch: setPartnerSearch,
    loading: partnerLoading, error: partnerError,
  } = useOptionAgent();
  const partnerOptions = Array.from(new Map(optionAgents.map((agent) => [agent.partner_id, agent])).values());
  const {
    response, error, loading, search, status, customerId, partnerId, statusOptions, pageSize,
    setPage, setPageSize, setSearch, setStatus, setCustomerId, setPartnerId, resetFilters,
  } = useDeposits();
  useErrorToast(error);
  const data = useMemo(() => response?.data ?? [], [response]);
  const meta = response?.meta;
  const columns = useMemo(() => getDepositColumns(), []);

  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber: meta?.from ?? 1 },
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasQuery = Boolean(search.trim() || status || customerId || partnerId);
  const emptyTitle = hasQuery ? "Tidak ada deposit yang cocok" : "Belum ada deposit";
  const emptyDescription = hasQuery ? "Coba ubah pencarian atau filter." : "";
  const showMobileCards = !loading && !error;

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Wallet
              className="size-6 shrink-0 text-emerald-500"
              aria-hidden="true"
            />
            <h1 className="text-lg font-bold text-slate-800 dark:text-white">
              Deposit
            </h1>
          </div>
          <p className="ml-8 text-xs text-slate-500 dark:text-slate-400">
            Daftar Deposit
          </p>
        </div>
        <div className="w-full lg:w-96">
          <FilterBar
            search={search}
            onSearchChange={setSearch}
            placeholder="Cari data disini..."
            active={hasQuery}
            filterPanelClassName="w-64 max-w-[calc(100vw-2rem)]"
            onReset={() => {
              resetFilters();
              setSelectedCustomer(null);
              setSelectedPartner(null);
              setCustomerSearch("");
              setPartnerSearch("");
              setOpenCustomerFilter(false);
              setOpenPartnerFilter(false);
            }}
          >
            <FilterSearchable<CustomerRecord>
              label="Pelanggan"
              open={openCustomerFilter}
              onOpenChange={setOpenCustomerFilter}
              search={customerSearch}
              onSearchChange={setCustomerSearch}
              placeholder="Semua"
              selectedLabel={selectedCustomer?.name}
              selectedKey={customerId || null}
              items={dataCustomer}
              getKey={(customer) => String(customer.id)}
              renderItem={(customer) => customer.name}
              emptyText={customerLoading ? "Memuat pelanggan..." : customerError ?? "Pelanggan tidak ditemukan."}
              onSelect={(customer) => {
                setSelectedCustomer(customer);
                setCustomerId(customer ? String(customer.id) : "");
                setCustomerSearch("");
                setOpenCustomerFilter(false);
              }}
            />
            <FilterSearchable<OptionAgent>
              label="Partner"
              open={openPartnerFilter}
              onOpenChange={setOpenPartnerFilter}
              search={partnerSearch}
              onSearchChange={setPartnerSearch}
              placeholder="Semua"
              selectedLabel={selectedPartner?.name}
              selectedKey={partnerId || null}
              items={partnerOptions}
              getKey={(agent) => agent.partner_id}
              renderItem={(agent) => agent.name}
              emptyText={partnerLoading ? "Memuat partner..." : partnerError ?? "Partner tidak ditemukan."}
              onSelect={(agent) => {
                setSelectedPartner(agent);
                setPartnerId(agent?.partner_id ?? "");
                setPartnerSearch("");
                setOpenPartnerFilter(false);
              }}
            />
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
          cellClassName="px-3 py-2"
          containerClassName="max-md:min-w-max"
          getBodyCellClassName={(columnId) => columnId === "status" ? "min-w-36 text-center" : ""}
        />
      </div>
      {showMobileCards && (
        <div className="min-h-0 flex-1 overflow-y-auto p-3 md:hidden">
          <MobileDataCard
            table={table}
            titleKey="deposit_number"
            titleLabel={depositNumberHeader}
            fullWidthColumns={["status"]}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
          />
        </div>
      )}
    </section>
  );
}
