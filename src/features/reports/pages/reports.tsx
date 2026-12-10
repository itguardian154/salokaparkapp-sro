import { dataTableFeatures } from "@/components/data-table/table-features";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { getReportColumns } from "../columns";
import type { ReportsRecord } from "../types/reports";
import { useMemo, useState } from "react";
import FilterBar from "@/components/Filter/filter-bar";
import FilterSearchable from "@/components/Filter/filter-searchable";
import type { Segment } from "@/features/master/master-segment/types/master-segment";
import { useSegments } from "@/features/master/master-segment/hooks/use-master-segment";
import { Button } from "@/components/ui/button";
import { FaBox, FaChartPie, FaDownload } from "react-icons/fa6";
import TablePagination from "@/components/data-table/table-pagination";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";

export default function ReportPage() {
  // dummy reports data
  const dataReports: ReportsRecord[] = [
    { id: 1, invoice_id: "INV/PIP/26/11/0035/1708", tanggal_invoice: "2023-11-01", travel_name: "Smailing Tour", travel_location: "DKI Jakarta / Jakarta Selatan", customer_name: "SMP Negeri 1 Jakarta", customer_segment: "Edukasi", customer_location: "DKI Jakarta / Jakarta Selatan", customer_pic: "Antika Lorien", customer_contact: "0800-0000-0001", sales_name: "Sales 1", segment_name: "Travel", tanggal_kedatangan: "2023-11-05", total_invoice: 1000000, sudah_bayar: 500000, sisa_bayar: 500000, status_pembayaran: "paid", nama_produk: "Produk A", qty: 2, harga: 500000, total_harga: 1000000 },
    { id: 2, invoice_id: "INV/PIP/26/11/0036/1708", tanggal_invoice: "2023-11-02", travel_name: "-", travel_location: "Jawa Barat / Bandung", customer_name: "TK Nusa Bakti", customer_segment: "Edukasi", customer_location: "Jawa Barat / Bandung", customer_pic: "Citra Aurelia", customer_contact: "0800-0000-0002", sales_name: "Sales 2", segment_name: "Edukasi", tanggal_kedatangan: "2023-11-06", total_invoice: 1500000, sudah_bayar: 750000, sisa_bayar: 750000, status_pembayaran: "paid", nama_produk: "Produk B", qty: 3, harga: 500000, total_harga: 1500000 },
    { id: 3, invoice_id: "INV/PIP/26/11/0037/1708", tanggal_invoice: "2023-11-03", travel_name: "-", travel_location: "Jawa Timur / Surabaya", customer_name: "PT Indoeskrim", customer_segment:"Corporate", customer_location: "Jawa Timur / Surabaya", customer_pic: "Valencia Celine", customer_contact: "0800-0000-0003", sales_name: "Sales 3", segment_name: "Corporate", tanggal_kedatangan: "2023-11-07", total_invoice: 2000000, sudah_bayar: 1000000, sisa_bayar: 1000000, status_pembayaran: "paid", products: [
      { nama_produk: "Produk C", qty: 2, harga: 500000, total_harga: 1000000 },
      { nama_produk: "Produk D", qty: 1, harga: 1000000, total_harga: 1000000 },
    ] },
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


  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FaChartPie
                className="text-emerald-500"
                aria-hidden="true"
              />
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
                </div>
              </FilterBar>
            </div>
            <div className="hidden gap-2 xl:flex">
                <Button
                  variant="blue"
                  onClick={() => {}}
                >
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
              // loading={loadingData}
              cellClassName="px-3 py-2"
              containerClassName="scrollbar-thumb-transparent"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700 md:hidden">
            {/* {error ? (
              <p
                role="alert"
                className="px-2 py-4 text-center text-sm text-red-600"
              >
                {error}
              </p>
            ) : loadingData ? (
              <p className="px-2 py-8 text-center text-sm text-slate-500">
                Memuat data invoice...
              </p>
            ) : ( */}
              <MobileDataCard
                table={table}
                titleKey="invoice_id"
                titleLabel="Invoice"
                icon={<FaBox className="h-5 w-5" aria-hidden="true" />}
                emptyTitle="Belum ada data invoice"
                emptyDescription="Data invoice akan ditampilkan di sini."
              />
            {/* )} */}
          </div>
        </>
      </div>
    </section>
  );
}
