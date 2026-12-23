import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";
import { depositAdjustmentTypeLabels, depositVoucherTypeLabels, type DepositAdjustmentRecord, type DepositDetail } from "./types/deposit";

export const depositNumberHeader = "Nomor Deposit";

const depositStatusVariants = new Map<string, "success" | "rose">([
  ["active", "success"],
  ["approved", "success"],
  ["completed", "success"],
  ["done", "success"],
  ["canceled", "rose"],
  ["cancelled", "rose"],
  ["failed", "rose"],
  ["rejected", "rose"],
]);

function getDepositStatusVariant(status: string | null | undefined) {
  const value = status?.trim().toLowerCase().replace(/[\s-]+/g, "_") ?? "";
  if (/^(awaiting|pending|submitted|waiting)(_|$)/.test(value)) {
    return value.split("_").includes("finance") ? "blue" : "amber";
  }

  return depositStatusVariants.get(value) ?? "muted";
}

export function getDepositColumns(): ColumnDef<typeof dataTableFeatures, DepositDetail, unknown>[] {
  return [
    {
      id: "number",
      header: "#",
      meta: { alignment: "center", numeric: true },
      cell: ({ row, table }) => row.index + (table.options.meta?.firstRowNumber ?? 1),
      enableHiding: false,
    },
    {
      accessorKey: "deposit_number",
      header: depositNumberHeader,
      enableHiding: false,
      cell: ({ row }) => (
        <Link
          to={`detail/${row.original.id}`}
          className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          {row.original.deposit_number}
        </Link>
      ),
    },
    {
      accessorKey: "customer_name",
      header: "Pelanggan",
      cell: ({ row }) => row.original.customer_name || "-",
    },
    {
      accessorKey: "partner_name",
      header: "Partner",
      cell: ({ row }) => row.original.partner_name || "-",
    },
    {
      accessorKey: "partner_branch_name",
      header: "Cabang Partner",
      cell: ({ row }) => row.original.partner_branch_name || "-",
    },
    {
      id: "sales_order_number",
      header: "Sales Order",
      cell: ({ row }) => {
        const numbers = [...new Set((row.original.sources ?? [])
          .map((source) => source.sales_order_number)
          .filter(Boolean))];
        return numbers.join(", ") || "-";
      },
    },
    {
      id: "tickets",
      header: "Total Tiket",
      meta: { alignment: "center", numeric: true },
      cell: ({ row }) => (row.original.sources ?? [])
        .reduce((sum, source) => sum + (source.tickets?.length ?? 0), 0)
        .toLocaleString("id-ID"),
    },
    {
      accessorKey: "balance",
      header: "Saldo Deposit",
      meta: { alignment: "right", numeric: true },
      cell: ({ row }) => formatRupiah(row.original.balance),
    },
    {
      accessorKey: "created_at",
      header: "Tanggal Dibuat",
      cell: ({ row }) => formatTanggal(row.original.created_at),
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { alignment: "center" },
      cell: ({ row: { original: deposit } }) => (
        <Badge
          variant={getDepositStatusVariant(deposit.status)}
          className="max-w-full whitespace-normal wrap-break-word px-3 capitalize md:min-w-32"
        >
          {deposit.status?.replaceAll("_", " ") || "-"}
        </Badge>
      ),
    },
  ];
}

export function getDepositAdjustmentColumns(): ColumnDef<typeof dataTableFeatures, DepositAdjustmentRecord, unknown>[] {
  return [
    {
      id: "number",
      header: "#",
      meta: { alignment: "center", numeric: true },
      cell: ({ row, table }) => row.index + (table.options.meta?.firstRowNumber ?? 1),
      enableHiding: false,
    },
    {
      accessorKey: "id",
      header: "ID Penyesuaian",
      enableHiding: false,
      cell: ({ row }) => row.original.id,
    },
    {
      accessorKey: "transaction_date",
      header: "Tanggal Transaksi",
      cell: ({ row }) => formatTanggal(row.original.transaction_date),
    },
    {
      accessorKey: "type",
      header: "Jenis Penyesuaian",
      cell: ({ row }) => depositAdjustmentTypeLabels[row.original.type] ?? (row.original.type?.replaceAll("_", " ") || "-"),
    },
    {
      accessorKey: "details",
      header: "Rincian Voucher",
      cell: ({ row }) => {
        const details = row.original.details ?? [];
        if (details.length === 0) return "-";

        return (
          <ul className="min-w-48 divide-y text-left">
            {details.map((detail) => (
              <li key={detail.id} className="space-y-1 py-2 first:pt-0 last:pb-0">
                <p className="wrap-anywhere font-semibold capitalize">{depositVoucherTypeLabels[detail.voucher_type] ?? (detail.voucher_type?.replaceAll("_", " ") || "-")}</p>
                <p className="text-xs text-muted-foreground">
                  {formatRupiah(detail.quantity, false)} × {formatRupiah(detail.unit_amount)}
                </p>
                <p className="text-sm font-semibold tabular-nums">{formatRupiah(detail.total_amount)}</p>
              </li>
            ))}
          </ul>
        );
      },
    },
    {
      accessorKey: "quantity",
      header: "Jumlah",
      meta: { alignment: "center", numeric: true },
      cell: ({ row }) => formatRupiah(row.original.quantity, false),
    },
    {
      accessorKey: "amount",
      header: "Nominal",
      meta: { alignment: "right", numeric: true },
      cell: ({ row }) => formatRupiah(row.original.amount),
    },
    {
      accessorKey: "balance_before",
      header: "Saldo Sebelum",
      meta: { alignment: "right", numeric: true },
      cell: ({ row }) => formatRupiah(row.original.balance_before),
    },
    {
      accessorKey: "balance_after",
      header: "Saldo Sesudah",
      meta: { alignment: "right", numeric: true },
      cell: ({ row }) => formatRupiah(row.original.balance_after),
    },
    {
      accessorKey: "notes",
      header: "Catatan",
      cell: ({ row }) => <span className="wrap-anywhere">{row.original.notes || "-"}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { alignment: "center" },
      cell: ({ row }) => (
        <Badge
          variant={getDepositStatusVariant(row.original.status)}
          className="max-w-full whitespace-normal wrap-break-word px-3 capitalize md:min-w-32"
        >
          {row.original.status_label || row.original.status?.replaceAll("_", " ") || "-"}
        </Badge>
      ),
    },
  ];
}
