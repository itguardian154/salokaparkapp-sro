import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { ColumnDef } from "@tanstack/react-table";
import type { ReportsRecord } from "./types/reports";
import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/utils";
import { FaBox } from "react-icons/fa6";

function renderProductDetails(report: ReportsRecord) {
  const hasProduct = report.nama_produk != null || report.qty != null
    || report.harga != null || report.total_harga != null;
  const products = report.products ?? (hasProduct ? [report] : []);

  if (products.length === 0) return "-";

  return (
    <ol className="grid gap-1.5 whitespace-normal md:min-w-56">
      {products.map((product, index) => (
        <li key={index} className="rounded-md border border-slate-200 px-2 py-1.5 dark:border-slate-700">
          <div className="flex items-start gap-1.5 text-xs">
            <FaBox className="mt-0.5 size-3 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <span className="min-w-0 flex-1 font-semibold wrap-break-word">
              {product.nama_produk ?? "-"}
            </span>
            <span className="shrink-0 rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-600 dark:bg-slate-700 dark:text-slate-200">
              Item {index + 1}
            </span>
          </div>
          <dl className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[10px] leading-tight">
            <div className="grow">
              <dt className="text-slate-500 dark:text-slate-400">Qty</dt>
              <dd className="font-semibold">{product.qty ?? "-"}</dd>
            </div>
            <div className="grow">
              <dt className="text-slate-500 dark:text-slate-400">Harga Satuan</dt>
              <dd className="whitespace-nowrap font-semibold">{product.harga == null ? "-" : formatRupiah(product.harga)}</dd>
            </div>
            <div className="grow">
              <dt className="text-slate-500 dark:text-slate-400">Subtotal</dt>
              <dd className="whitespace-nowrap font-semibold">{product.total_harga == null ? "-" : formatRupiah(product.total_harga)}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}

export function getReportColumns(): ColumnDef<typeof dataTableFeatures, ReportsRecord, unknown>[] {
  return [
    {
      id: "no",
      header: "#",
      cell: ({ row }) => row.index + 1,
    },
    {
      accessorKey: "invoice_id",
      header: "Nomor",
      cell: ({ row }) => (
        <div
          className="font-mono text-md font-semibold tracking-tight text-blue-600 dark:text-blue-500 hover:underline cursor-pointer"
        >
          {row.original.invoice_id}
        </div>
      ),
    },
     {
      accessorKey: "sales_name",
      header: "Sales",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.sales_name ?? "-"}</span>
          </div>
        );
      },
    },
   {
  accessorKey: "segment_name",
  header: "Segment",
  cell: ({ row }) => {
    return (
      <div className="flex items-center gap-2 whitespace-nowrap">
        <FaBox className="h-3 w-3 text-slate-400" />
          {row.original.segment_name ?? "-"}
      </div>
    );
  },
},
    {
      id: "travel",
      header: "Travel",
       columns: [
        {
          accessorKey: "travel_name",
          header: "Nama Travel ",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.travel_name ?? "-"}
            </div>
          ),
        },
        {
          accessorKey: "travel_location",
          header: "Provinsi/Kota",
          cell: ({ row }) =>  (
            <div className="whitespace-nowrap">{row.original.travel_location ?? "-"}</div>
          ),
        },
      ],
    },
    {
      id: "customer",
      header: "Group",
      columns: [
        {
          accessorKey: "customer_name",
          header: "Nama Group",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.customer_name ?? "-"}
            </div>
          ),
        },
         {
          accessorKey: "customer_segment",
          header: "Segment",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.customer_segment ?? "-"}
            </div>
          ),
        },
        {
          accessorKey: "customer_location",
          header: "Provinsi/Kota",
          cell: ({ row }) =>  (
            <div className="whitespace-nowrap">{row.original.customer_location ?? "-"}</div>
          ),
        },
        {
          accessorKey: "customer_pic",
          header: "Nama PIC",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">{row.original.customer_pic ?? "-"}</div>
          ),
        },
        {
          accessorKey: "customer_contact",
          header: "Kontak Pelanggan",
          cell: ({ row }) => (
            <span className="whitespace-nowrap">
              {row.original.customer_contact ?? "-"}
            </span>
          ),
        },
      ],
    },
    {
      accessorKey: "tanggal_kedatangan",
      header: "Tanggal Kedatangan",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.tanggal_kedatangan ?? "-"}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "total_invoice",
      header: "Total Invoice",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{formatRupiah(row.original.total_invoice ?? "-")}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "sudah_bayar",
      header: "Sudah Bayar",
      cell: ({ row }) => {  
        return (
          <div className="whitespace-nowrap">
            <span>{formatRupiah(row.original.sudah_bayar ?? "-")}</span>
          </div>
        );
      }
    },
    {
      accessorKey: "sisa_bayar",
      header: "Sisa Bayar",
      cell: ({ row }) => {  
        return (
          <div className="whitespace-nowrap">
            <span>{formatRupiah(row.original.sisa_bayar ?? "-")}</span>
          </div>
        );
      }
    },
    {
      accessorKey: "status_pembayaran",
      header: "Status Pembayaran",
      cell: ({ row }) => {
        const variant =
          row.original.status_pembayaran === "partially_paid"
            ? "amber"
            : row.original.status_pembayaran === "paid"
              ? "success"
              : "muted";

        return (
          <div className="flex lg:justify-center capitalize">
            <Badge variant={variant}>{row.original.status_pembayaran}</Badge>
          </div>
        );
      },
    },
    {
      id: "products",
      header: "Items / Product Details",
      cell: ({ row }) => renderProductDetails(row.original),
    },
  ];
}
