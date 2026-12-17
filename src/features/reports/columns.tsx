import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { ColumnDef } from "@tanstack/react-table";
import type { ReportsRecord } from "./types/reports";
import { Badge } from "@/components/ui/badge";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import ProductDetails from "./components/product-details";
import { formatPaymentField, paymentFields } from "./payment-details";
import { MdCategory, MdFlight, MdGroups, MdPayments } from "react-icons/md";

export function getReportColumns(): ColumnDef<
  typeof dataTableFeatures,
  ReportsRecord,
  unknown
>[] {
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
        <div className="font-mono text-md font-semibold tracking-tight text-blue-600 dark:text-blue-500 hover:underline">
          {row.original.invoice_id}
        </div>
      ),
    },
    {
      accessorKey: "tanggal_invoice",
      header: "Tanggal Invoice",
      cell: ({ row }) => {
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {formatTanggal(row.original.tanggal_invoice ?? "-")}
          </span>
        );
      },
    },
    {
      accessorKey: "tanggal_kedatangan",
      header: "Tanggal Kedatangan",
      cell: ({ row }) => {
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {formatTanggal(row.original.tanggal_kedatangan ?? "-")}
          </span>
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
      accessorKey: "segment_name",
      header: "Segmen",
      cell: ({ row }) => {
        return (
          <Badge variant="success" className="gap-1">
            <MdCategory />
            {row.original.segment_name ?? "-"}
          </Badge>
        );
      },
    },
    {
      id: "travel",
      header: () => (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <MdFlight
            aria-hidden="true"
            className="size-4 shrink-0"
          />
          Travel
        </span>
      ),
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
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.travel_location ?? "-"}
            </div>
          ),
        },
      ],
    },
    {
      id: "customer",
      header: () => (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <MdGroups
            aria-hidden="true"
            className="size-4 shrink-0"
          />
          Group
        </span>
      ),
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
          header: "Segmen",

          cell: ({ row }) => (
            <Badge variant="blue" className="gap-1">
              <MdCategory />
              {row.original.customer_segment ?? "-"}
            </Badge>
          ),
        },
        {
          accessorKey: "customer_location",
          header: "Provinsi/Kota",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.customer_location ?? "-"}
            </div>
          ),
        },
        {
          accessorKey: "customer_pic",
          header: "Nama PIC",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.customer_pic ?? "-"}
            </div>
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
      id: "products",
      header: "Details Pesanan",
      cell: ({ row }) => (
        <ProductDetails key={row.original.id} report={row.original} />
      ),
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
      },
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
      },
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
      id: "payment_details",
      header: () => (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <MdPayments
            aria-hidden="true"
            className="size-4 shrink-0"
          />
          Detail Pembayaran
        </span>
      ),
      columns: paymentFields.map(([field, header]) => ({
        id: `payment_${field}`,
        header,
        cell: ({ row }) => {
          const payments = row.original.payments;
          if (!payments?.length) return <div className="text-center">-</div>;

          return (
            <ul className="divide-y divide-slate-200 whitespace-nowrap text-center dark:divide-slate-700">
              {payments.map((payment, index) => (
                <li key={index} className="py-1 leading-5">
                  {formatPaymentField(payment, field)}
                </li>
              ))}
            </ul>
          );
        },
      })),
    },
  ];
}
