import { dataTableFeatures } from "@/components/data-table/table-features";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { getReportColumns } from "../columns";
import { getReportBodyCellClassName } from "../report-colors";
import type { ReportsRecord } from "../types/reports";
import { useMemo, useState } from "react";
import FilterBar from "@/components/Filter/filter-bar";
import FilterSearchable from "@/components/Filter/filter-searchable";
import type { Segment } from "@/features/master/master-segment/types/master-segment";
import { useSegments } from "@/features/master/master-segment/hooks/use-master-segment";
import { Button } from "@/components/ui/button";
import { FaChartPie, FaDownload } from "react-icons/fa6";
import TablePagination from "@/components/data-table/table-pagination";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileReportList from "../components/mobile-report-list";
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

export default function ReportPage() {
  const [arrivalDateRange, setArrivalDateRange] = useState<DateRange>();
  const [invoiceDateRange, setInvoiceDateRange] = useState<DateRange>();

  // dummy reports data
  const dataReports: ReportsRecord[] = [
    {
      id: 1,
      invoice_id: "INV/PIP/26/11/0035/1708",
      tanggal_invoice: "2023-11-01",
      travel_name: "Smailing Tour",
      travel_location: "DKI Jakarta / Jakarta Selatan",
      customer_name: "SMP Negeri 1 Jakarta",
      customer_segment: "Edukasi",
      customer_location: "DKI Jakarta / Jakarta Selatan",
      customer_pic: "Antika Lorien",
      customer_contact: "0800-0000-0001",
      sales_name: "Sales 1",
      segment_name: "Travel",
      tanggal_kedatangan: "2023-11-05",
      total_invoice: 1000000,
      sudah_bayar: 500000,
      sisa_bayar: 500000,
      status_pembayaran: "paid",
      nama_produk: "Produk A",
      kategori: "Tiket",
      qty: 2,
      harga: 500000,
      total_harga: 1000000,
    },
    {
      id: 2,
      invoice_id: "INV/PIP/26/11/0036/1708",
      tanggal_invoice: "2023-11-02",
      travel_name: "-",
      travel_location: "Jawa Barat / Bandung",
      customer_name: "TK Nusa Bakti",
      customer_segment: "Edukasi",
      customer_location: "Jawa Barat / Bandung",
      customer_pic: "Citra Aurelia",
      customer_contact: "0800-0000-0002",
      sales_name: "Sales 2",
      segment_name: "Edukasi",
      tanggal_kedatangan: "2023-11-06",
      total_invoice: 1500000,
      sudah_bayar: 750000,
      sisa_bayar: 750000,
      status_pembayaran: "paid",
      nama_produk: "Produk B",
      kategori: "Tiket",
      qty: 3,
      harga: 500000,
      total_harga: 1500000,
    },
    {
      id: 3,
      invoice_id: "INV/PIP/26/11/0037/1708",
      tanggal_invoice: "2023-11-03",
      travel_name: "-",
      travel_location: "Jawa Timur / Surabaya",
      customer_name: "PT Indoeskrim",
      customer_segment: "Corporate",
      customer_location: "Jawa Timur / Surabaya",
      customer_pic: "Valencia Celine",
      customer_contact: "0800-0000-0003",
      sales_name: "Sales 3",
      segment_name: "Corporate",
      tanggal_kedatangan: "2023-11-07",
      total_invoice: 2000000,
      sudah_bayar: 1000000,
      sisa_bayar: 1000000,
      status_pembayaran: "paid",
      products: [
        {
          nama_produk: "Produk C",
          kategori: "Tiket",
          qty: 2,
          harga: 500000,
          total_harga: 1000000,
        },
        {
          nama_produk: "Produk D",
          kategori: "FnB",
          qty: 1,
          harga: 1000000,
          total_harga: 1000000,
        },
        {
          nama_produk: "Produk E",
          kategori: "FnB",
          qty: 1,
          harga: 1000000,
          total_harga: 1000000,
        },
      ],
      payments: [
        {
          payment_date: "2023-11-03",
          amount: 400000,
          bank_name: "BCA",
          account_number: "0000888",
          payment_method: "Transfer",
          payment_type: "DP",
          pic_name: "Valencia Celine",
        },
        {
          payment_date: "2023-11-06",
          amount: 600000,
          payment_method: "Cash",
          payment_type: "DP",
          pic_name: "Valencia Celine",
        },
      ],
    },
  ];

  // Table
  const columns = useMemo(() => getReportColumns(), []);
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});

  const table = useTable({
    features: dataTableFeatures,
    data: dataReports,
    columns,
    state: {
      columnVisibility,
      // pagination: { pageIndex: 0, pageSize: itemPerPage },
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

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
                search={""}
                onSearchChange={() => {}}
                active={false}
                onReset={() => {}}
              >
                <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="w-full">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-200">
                        Tanggal Invoice
                      </label>
                      <DateRangePicker
                        value={invoiceDateRange}
                        onChange={(range) => {
                          setInvoiceDateRange(range);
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
                      selectedLabel={null}
                      selectedKey={null}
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
                      onSelect={() => {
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
                      selectedKey={null}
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
                      selectedKey={null}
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
                      selectedKey={null}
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
                        setCustomerSearch("");
                        setOpenCustomerFilter(false);
                      }}
                    />
                  </div>
                  <div className="w-full">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-200">
                        Tanggal Kedatangan
                      </label>
                      <DateRangePicker
                        value={arrivalDateRange}
                        onChange={(range) => {
                          setArrivalDateRange(range);
                        }}
                      />
                    </div>
                  </div>
                  <div className="w-full">
                    <FilterSelect
                      label="Status"
                      value={""}
                      onChange={() => {}}
                      placeholder="Semua"
                      options={[
                        { value: "belum_dibayar", label: "Belum Dibayar" },
                        {
                          value: "dibayar_sebagian",
                          label: "Dibayar Sebagian",
                        },
                        {
                          value: "done",
                          label: "Done",
                        },
                      ]}
                    />
                  </div>
                </div>
              </FilterBar>
            </div>
            <div className="hidden gap-2 xl:flex">
              <Button variant="blue" onClick={() => {}}>
                <FaDownload className="text-[16px]" />
                Export
              </Button>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
          <TablePagination
            leftSlot={<ColumnVisibility table={table} />}
            itemPerPage={25}
            setItemPerPage={() => {}}
            currentPage={1}
            lastPage={1}
            fromPage={0}
            toPage={0}
            totalData={0}
            onPrev={() => {}}
            onNext={() => {}}
          />
        </div>

        <>
          <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
            <DataTable
              table={table}
              stickyColumnId="invoice_id"
              getBodyCellClassName={getReportBodyCellClassName}
              // loading={loadingData}
              cellClassName="px-3 py-2"
              containerClassName="scrollbar-thumb-transparent"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700 md:hidden">
            <MobileReportList
              reports={table.getRowModel().rows.map((row) => row.original)}
            />
          </div>
        </>
      </div>
    </section>
  );
}
