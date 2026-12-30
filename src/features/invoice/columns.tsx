import { Badge } from "@/components/ui/badge";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { InvoiceRecord } from "./types/invoice";
import type { ColumnDef } from "@tanstack/react-table";
import { NavLink } from "react-router-dom";
import { formatRupiah } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { HardDriveUpload, Image } from "lucide-react";

export function getInvoiceColumns(
  onUploadRecommendation: (invoice: InvoiceRecord) => void,
): ColumnDef<
  typeof dataTableFeatures,
  InvoiceRecord,
  unknown
>[] {
  return [
    {
      id: "no",
      header: "#",
      cell: ({ row, table }) =>
        row.index + (table.options.meta?.firstRowNumber || 1),
    },
    {
      accessorKey: "invoice_id",
      header: "Nomor",
      cell: ({ row }) => (
        <NavLink
          to={`/invoice/detail/${row.original.id}`}
          className="font-mono text-md font-semibold tracking-tight text-blue-600 dark:text-blue-500 hover:underline cursor-pointer"
        >
          {row.original.invoice_id}
        </NavLink>
      ),
    },
    {
      accessorKey: "sales",
      header: "Sales",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.sales ?? "-"}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "segment_name",
      header: "Segmen",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.segment_name ?? "-"}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "partner_name",
      header: "Travel",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.partner_name ?? "-"}</span>
          </div>
        );
      },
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
      accessorKey: "kedatangan",
      header: "Kedatangan",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{row.original.kedatangan ?? "-"}</span>
          </div>
        );
      },
    },
    // {
    //   accessorKey: "ticket",
    //   header: "Tiket",
    // },
    {
      accessorKey: "revenue",
      header: "Revenue",
      cell: ({ row }) => {
        return (
          <div className="whitespace-nowrap">
            <span>{formatRupiah(row.original.revenue)}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const variant =
          row.original.status_value === "waiting_sales_spv_or_manager"
            ? "amber"
            : row.original.status_value === "waiting_finance"
              ? "blue"
              : row.original.status_value === "done"
                ? "success"
                : "muted";

        return (
          <div className="flex lg:justify-center min-w-[180px]">
            <Badge variant={variant}>{row.original.status}</Badge>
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
          <div className="flex lg:justify-center capitalize whitespace-nowrap">
            <Badge variant={variant}>
              {row.original.payment_status == "partially_paid"
                ? "Dibayar Sebagian"
                : row.original.payment_status == "paid"
                  ? "Lunas"
                  : row.original.payment_status}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "recommendation_letter",
      header: "Surat Rekomendasi",
      cell: ({ row }) => {
        const letter = row.original.recommendation_letter;
        if (!letter?.url || !/^https?:\/\//i.test(letter.url)) return "-";

        return (
          <div className="flex lg:justify-center">
            <a
              href={letter.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "litleSekunder", size: "litle" })}
              title={letter.name}
              aria-label={`Buka surat rekomendasi ${letter.name} di tab baru`}
            >
              <Image aria-hidden="true" />
            </a>
          </div>
        );
      },
    },

    {
      accessorKey: "aksi",
      header: "Aksi",
      cell: ({ row }) => {
        return (
          <div className="flex lg:justify-center">
            <Button
              type="button"
              variant="primer"
              size="litle"
              title="Upload Surat Rekomendasi"
              aria-label="Upload Surat Rekomendasi"
              onClick={() => onUploadRecommendation(row.original)}
            >
              <HardDriveUpload aria-hidden="true" />
            </Button>
          </div>
        );
      },
    },
  ];
}
