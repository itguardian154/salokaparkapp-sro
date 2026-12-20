import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { ColumnDef } from "@tanstack/react-table";
import type { ReportsRecord } from "./types/reports";
import { Badge } from "@/components/ui/badge";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import ProductDetails from "./components/product-details";
import { formatPaymentField, paymentFields } from "./payment-details";
import { getCustomerLocation, getPartnerLocation, getRemainingAmount } from "./utils/report-utils";
import { MdCategory, MdFlight, MdGroups, MdPayments } from "react-icons/md";

export function getReportColumns(categories: Record<number, string>): ColumnDef<
  typeof dataTableFeatures,
  ReportsRecord,
  unknown
>[] {
  return [
    {
      id: "no",
      header: "#",
      cell: ({ row, table }) => (table.options.meta?.firstRowNumber ?? 1) + row.index,
    },
    {
      accessorKey: "invoice_number",
      header: "Nomor",
      cell: ({ row }) => (
        <div className="font-mono text-md font-semibold tracking-tight text-blue-600 dark:text-blue-500 hover:underline">
          {row.original.invoice_number ?? row.original.invoice?.invoice_number ?? "-"}
        </div>
      ),
    },
    {
      id: "invoice_date",
      header: "Tanggal Invoice",
      cell: ({ row }) => {
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {formatTanggal(row.original.invoice?.invoice_date ?? "-")}
          </span>
        );
      },
    },
    {
      accessorKey: "arrival_date",
      header: "Tanggal Kedatangan",
      cell: ({ row }) => {
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {formatTanggal(row.original.arrival_date ?? "-")}
          </span>
        );
      },
    },
    {
      accessorKey: "sales_person_name",
      header: "Sales",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.sales_person_name ?? "-"}</span>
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
          accessorKey: "partner_name",
          header: "Nama Travel ",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.invoice?.partner_name ?? "-"}
            </div>
          ),
        },
        {
          id: "partner_province",
          header: "Provinsi/Kota",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {getPartnerLocation(row.original)}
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
              {row.original.invoice?.customer_name ?? "-"}
            </div>
          ),
        },
        {
          id: "customer_segment_name",
          header: "Segmen",

          cell: ({ row }) => (
            <Badge variant="blue" className="gap-1">
              <MdCategory />
              {row.original.segment_name ?? "-"}
            </Badge>
          ),
        },
        {
          id: "customer_province",
          header: "Provinsi/Kota",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {getCustomerLocation(row.original)}
            </div>
          ),
        },
        {
          id: "customer_contact_person",
          header: "Nama PIC",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              {row.original.invoice?.customer_contact_person ?? "-"}
            </div>
          ),
        },
        {
          id: "customer_phone",
          header: "Kontak Pelanggan",
          cell: ({ row }) => (
            <span className="whitespace-nowrap">
              {row.original.invoice?.customer_phone ?? "-"}
            </span>
          ),
        },
      ],
    },

    {
      id: "items",
      header: "Details Pesanan",
      cell: ({ row }) => (
        <ProductDetails key={row.original.id} report={row.original} categories={categories} />
      ),
    },
    {
      accessorKey: "total_amount",
      header: "Total Invoice",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{formatRupiah(row.original.invoice?.total_amount ?? row.original.total_amount ?? "-")}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "paid_amount",
      header: "Sudah Bayar",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{formatRupiah(row.original.invoice?.paid_amount ?? row.original.paid_amount ?? "-")}</span>
          </div>
        );
      },
    },
    {
      id: "remaining_amount",
      header: "Sisa Bayar",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{formatRupiah(getRemainingAmount(row.original))}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "payment_status",
      header: "Status Pembayaran",
      cell: ({ row }) => {
        const variant =
          row.original.payment_status === "partially_paid"
            ? "amber"
            : row.original.payment_status === "paid"
              ? "success"
              : "muted";

        return (
          <div className="flex lg:justify-center capitalize">
            <Badge variant={variant}>{row.original.payment_status}</Badge>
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
          const payments = row.original.invoice?.payments;
          if (!payments?.length) return <div className="text-center">-</div>;

          return (
            <ul className="divide-y divide-slate-200 whitespace-nowrap text-center dark:divide-slate-700">
              {payments.map((payment) => (
                <li key={payment.id} className="py-1 leading-5">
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
