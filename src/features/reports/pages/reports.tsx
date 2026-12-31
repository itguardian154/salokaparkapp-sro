import { dataTableFeatures } from "@/components/data-table/table-features";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { getReportColumns } from "../columns";
import { getReportBodyCellClassName } from "../report-colors";
import { useReports } from "../hooks/use-reports";
import { useExportReport } from "../hooks/use-export-report";
import { useReportCategories } from "../hooks/use-report-categories";
import { getReportDate, todayDateRange } from "../utils/report-utils";
import { useMemo, useState } from "react";
import FilterBar from "@/components/Filter/filter-bar";
import FilterSearchable from "@/components/Filter/filter-searchable";
import type { Segment } from "@/features/master/master-segment/types/master-segment";
import { useSegments } from "@/features/master/master-segment/hooks/use-master-segment";
import { Button } from "@/components/ui/button";
import { FaChartPie, FaDownload } from "react-icons/fa6";
import { Loader2 } from "lucide-react";
import TablePagination from "@/components/data-table/table-pagination";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileReportList from "../components/mobile-report-list";
import MobileFloatingActionButton from "@/components/mobile-floating-action-button";
import { useKaryawan } from "@/features/karyawan/hooks/use-karyawan";
import useCustomer from "@/features/customers/hooks/use-customer";
import useOptionAgent from "@/features/master/master-agen/hooks/use-option-agen";
import type { OptionAgent } from "@/features/master/master-agen/types/master-agen";
import type { DateRange } from "react-day-picker";
import { isEligibleInvoiceSales } from "@/features/invoice/utils/invoice-sales";
import type { Karyawan } from "@/features/karyawan/types/karyawan";
import type { CustomerRecord } from "@/features/customers/types/customer";
import DateRangePicker from "@/components/date-range-picker";
import FilterSelect from "@/components/Filter/filter-select";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import type { ReportQueryParams } from "../types/reports";

export default function ReportPage() {
  const canExportReport = hasPermission("report.export");
  const [defaultDateRange] = useState(todayDateRange);
  const [arrivalDateRange, setArrivalDateRange] = useState<DateRange>(defaultDateRange);
  const [invoiceDateRange, setInvoiceDateRange] = useState<DateRange>();
  const [search, setSearch] = useState("");
  const [approval_status, setApprovalStatus] = useState("");
  const [payment_status, setPaymentStatus] = useState("");
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);
  const [page, setPage] = useState(1);
  const [itemPerPage, setItemPerPage] = useState(25);
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});

  // Get Segmen
  const [openSegment, setOpenSegment] = useState(false);
  const [searchSegment, setSearchSegment] = useState("");
  const {
    segments,
    loading: segmentsLoading,
    error: segmentsError,
  } = useSegments({ is_active: true });

  // Get Sales
  const [openSalesFilter, setOpenSalesFilter] = useState(false);
  const [selectedSalesFilter, setSelectedSalesFilter] =
    useState<Karyawan | null>(null);

  const {
    karyawan,
    searchKaryawan,
    setSearchKaryawan,
    loading: karyawanLoading,
    error: karyawanError,
  } = useKaryawan();
  const eligibleKaryawan = karyawan.filter(isEligibleInvoiceSales);

  // Get Customer
  const [openCustomerFilter, setOpenCustomerFilter] = useState(false);
  const [selectedCustomerFilter, setSelectedCustomerFilter] =
    useState<CustomerRecord | null>(null);

  const {
    dataCustomer,
    searchData: customerSearch,
    setSearchData: setCustomerSearch,
    loadingData: customerLoading,
    error: customerError,
  } = useCustomer({ is_active: true });

  // Data option agen
  const [openAgenFilter, setOpenAgenFilter] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<OptionAgent | null>(null);

  const {
    optionAgents,
    loading: loadingAgents,
    error: agentsError,
    search: searchAgent,
    setSearch: setSearchAgent,
  } = useOptionAgent({ is_active: true });

  const today = getReportDate(defaultDateRange.from);
  const date_from = getReportDate(arrivalDateRange?.from) || today;
  const date_to = getReportDate(arrivalDateRange?.to) || date_from;
  const { exporting, handleExport } = useExportReport();
  const exportCurrentReport = () => {
    if (canExportReport) void handleExport({ date_from, date_to });
  };
  const request = useMemo<ReportQueryParams>(() => ({
    date_from,
    date_to,
    page,
    per_page: itemPerPage,
    search: search.trim() || undefined,
    segment_id: selectedSegment ? String(selectedSegment.id) : undefined,
    partner_id: selectedAgent?.partner_id,
    sales_person_id: selectedSalesFilter?.id_absen,
    customer_id: selectedCustomerFilter ? String(selectedCustomerFilter.id) : undefined,
    invoice_date_from: getReportDate(invoiceDateRange?.from) || undefined,
    invoice_date_to: getReportDate(invoiceDateRange?.to ?? invoiceDateRange?.from) || undefined,
    approval_status: approval_status || undefined,
    payment_status: payment_status || undefined,
  }), [
    date_from, date_to, page, itemPerPage, search, selectedSegment, selectedAgent,
    selectedSalesFilter, selectedCustomerFilter, invoiceDateRange, approval_status, payment_status,
  ]);
  const { rows, pagination, loading, error } = useReports(request);
  const categories = useReportCategories();
  const columns = useMemo(() => getReportColumns(categories), [categories]);
  const currentPage = pagination?.current_page ?? page;
  const lastPage = pagination?.last_page ?? page;
  const fromPage = pagination?.from ?? 0;
  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber: fromPage },
    data: rows,
    columns,
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const hasFilters = Boolean(
    approval_status || payment_status || selectedSegment || selectedAgent ||
    selectedSalesFilter || selectedCustomerFilter || invoiceDateRange?.from || search ||
    date_from || date_to,
  );

  const resetFilters = () => {
    setSearch("");
    setApprovalStatus("");
    setPaymentStatus("");
    setSelectedSegment(null);
    setSelectedAgent(null);
    setSelectedSalesFilter(null);
    setSelectedCustomerFilter(null);
    setArrivalDateRange(defaultDateRange);
    setInvoiceDateRange(undefined);
    setPage(1);
  };

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FaChartPie className="text-emerald-500" aria-hidden="true" />
              <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                Reports
              </h1>
            </div>
            <p className="ml-6 text-xs text-slate-500 dark:text-slate-400">
              Daftar Report SRO
            </p>
          </div>

          <div className="flex w-full items-center gap-3 lg:w-auto">
            <div className="w-full lg:w-96">
              <FilterBar
                search={search}
                onSearchChange={(value) => { setSearch(value); setPage(1); }}
                active={hasFilters}
                onReset={resetFilters}
              >
                <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="w-full">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-200">
                        Tanggal Kedatangan
                      </label>
                      <DateRangePicker
                        required
                        value={arrivalDateRange}
                        onChange={(range) => {
                          setArrivalDateRange(range ?? defaultDateRange);
                          setPage(1);
                        }}
                      />
                    </div>
                  </div>
                  <div className="w-full">
                    <FilterSearchable<Segment>
                      label="Segmen"
                      open={openSegment}
                      onOpenChange={setOpenSegment}
                      search={searchSegment}
                      onSearchChange={setSearchSegment}
                      placeholder="Semua"
                      selectedLabel={selectedSegment?.name ?? null}
                      selectedKey={selectedSegment ? String(selectedSegment.id) : null}
                      emptyText={
                        segmentsLoading
                          ? "Memuat segmen..."
                          : (segmentsError ?? "Segmen tidak ditemukan.")
                      }
                      items={segments.filter((item) =>
                        item.name
                          .toLowerCase()
                          .includes(searchSegment.toLowerCase().trim()),
                      )}
                      getKey={(item) => String(item.id)}
                      renderItem={(item) => item.name}
                      onSelect={(item) => {
                        setSelectedSegment(item);
                        setPage(1);
                        setSearchSegment("");
                        setOpenSegment(false);
                      }}
                    />
                  </div>
                  <div className="w-full">
                    <FilterSearchable<OptionAgent>
                      label="Agen"
                      open={openAgenFilter}
                      onOpenChange={setOpenAgenFilter}
                      search={searchAgent}
                      onSearchChange={setSearchAgent}
                      placeholder="Semua"
                      selectedLabel={selectedAgent?.label ?? null}
                      selectedKey={selectedAgent?.partner_id ?? null}
                      emptyText={
                        loadingAgents
                          ? "Memuat data agen..."
                          : (agentsError ?? "Agen tidak ditemukan.")
                      }
                      items={optionAgents}
                      getKey={(agent) => agent.partner_id}
                      renderItem={(agent) => agent.label}
                      onSelect={(agent) => {
                        setSelectedAgent(agent);
                        setPage(1);
                        setSearchAgent("");
                        setOpenAgenFilter(false);
                      }}
                    />
                  </div>
                  <div className="w-full">
                    <FilterSearchable<Karyawan>
                      label="Sales"
                      open={openSalesFilter}
                      onOpenChange={setOpenSalesFilter}
                      search={searchKaryawan}
                      onSearchChange={setSearchKaryawan}
                      placeholder="Semua"
                      selectedLabel={selectedSalesFilter?.name ?? null}
                      selectedKey={selectedSalesFilter?.id_absen ?? null}
                      emptyText={
                        karyawanLoading
                          ? "Memuat data sales..."
                          : (karyawanError ?? "Sales tidak ditemukan.")
                      }
                      items={eligibleKaryawan}
                      getKey={(item) => item.id_absen}
                      renderItem={(item) => item.name}
                      onSelect={(item) => {
                        setSelectedSalesFilter(item);
                        setPage(1);
                        setSearchKaryawan("");
                        setOpenSalesFilter(false);
                      }}
                    />
                  </div>
                  <div className="w-full">
                    <FilterSearchable<CustomerRecord>
                      label="Nama Group"
                      open={openCustomerFilter}
                      onOpenChange={setOpenCustomerFilter}
                      search={customerSearch}
                      onSearchChange={setCustomerSearch}
                      placeholder="Semua"
                      selectedLabel={selectedCustomerFilter?.name ?? null}
                      selectedKey={selectedCustomerFilter ? String(selectedCustomerFilter.id) : null}
                      emptyText={
                        customerLoading
                          ? "Memuat customer..."
                          : (customerError ?? "Customer tidak ditemukan.")
                      }
                      items={dataCustomer.filter(
                        (customer) => customer.is_active,
                      )}
                      getKey={(customer) => String(customer.id)}
                      renderItem={(customer) => customer.name}
                      onSelect={(customer) => {
                        setSelectedCustomerFilter(customer);
                        setPage(1);
                        setCustomerSearch("");
                        setOpenCustomerFilter(false);
                      }}
                    />
                  </div>
                  <div className="w-full">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-200">
                        Tanggal Invoice
                      </label>
                      <DateRangePicker
                        value={invoiceDateRange}
                        onChange={(range) => {
                          setInvoiceDateRange(range);
                          setPage(1);
                        }}
                      />
                    </div>
                  </div>
                  <div className="w-full">
                    <FilterSelect
                      label="Status Pembayaran"
                      value={payment_status}
                      onChange={(value) => { setPaymentStatus(value); setPage(1); }}
                      placeholder="Semua"
                      options={[
                        { value: "unpaid", label: "Belum Dibayar" },
                        { value: "partially_paid", label: "Dibayar Sebagian" },
                        { value: "paid", label: "Done" },
                      ]}
                    />
                  </div>
                  <div className="w-full">
                    <FilterSelect
                      label="Status Persetujuan"
                      value={approval_status}
                      onChange={(value) => { setApprovalStatus(value); setPage(1); }}
                      placeholder="Semua"
                      options={[
                        { value: "draft", label: "Draft" },
                        { value: "waiting_sales_spv_or_manager", label: "Menunggu Persetujuan SPV/Manager Sales" },
                        { value: "waiting_finance", label: "Waiting Finance" },
                        { value: "done", label: "Done" },
                      ]}
                    />
                  </div>
                </div>
              </FilterBar>
            </div>
            {canExportReport && <div className="hidden gap-2 md:flex">
              <Button
                variant="blue"
                disabled={exporting}
                onClick={exportCurrentReport}
              >
                {exporting ? <Loader2 className="size-4 animate-spin" /> : <FaDownload className="text-[16px]" />}
                {exporting ? "Exporting..." : "Export"}
              </Button>
            </div>}
          </div>
        </div>

        <div className="shrink-0 border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
          <TablePagination
            leftSlot={<ColumnVisibility table={table} />}
            itemPerPage={itemPerPage}
            setItemPerPage={(value) => { setItemPerPage(value); setPage(1); }}
            currentPage={currentPage}
            lastPage={lastPage}
            fromPage={fromPage}
            toPage={pagination?.to ?? 0}
            totalData={pagination?.total ?? 0}
            onPrev={() => setPage(Math.max(1, currentPage - 1))}
            onNext={() => setPage(Math.min(lastPage, currentPage + 1))}
          />
        </div>

        {error && (
          <p role="alert" className="shrink-0 bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
        )}
        <>
          <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
            <DataTable
              table={table}
              stickyColumnId="invoice_number"
              getBodyCellClassName={getReportBodyCellClassName}
              loading={loading}
              cellClassName="px-3 py-2"
              containerClassName="scrollbar-thumb-transparent"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-24 scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700 md:hidden">
            {loading ? (
              <p className="py-8 text-center text-sm text-slate-500">Sedang memuat data...</p>
            ) : (
              <MobileReportList
                reports={table.getRowModel().rows.map((row) => row.original)}
                categories={categories}
              />
            )}
          </div>
        </>
      </div>
      {canExportReport && <MobileFloatingActionButton
        ariaLabel="Export Report"
        colorClassName="bg-blue-600 hover:bg-blue-700"
        disabled={exporting}
        onClick={exportCurrentReport}
        icon={exporting ? <Loader2 className="size-5 animate-spin" /> : <FaDownload className="text-xl" />}
      />}
    </section>
  );
}
