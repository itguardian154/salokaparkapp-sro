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
      accessorKey: "travel_name",
      header: "Travel",
      cell: ({ row }) => {  
          return (
            <div className="whitespace-nowrap">
              <span>{row.original.travel_name ?? "-"}</span>
            </div>
          );
      }
    },
    {
      accessorKey: "customer_name",
      header: "Group",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.customer_name ?? "-"}</span>
          </div>
        );
      },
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
