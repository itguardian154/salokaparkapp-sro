import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatRupiah, formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";
import TicketAdjustmentApprovalFooter from "../components/ticket-adjustment-approval-footer";
import {
  depositAdjustmentTypeLabels,
  // depositStatusLabels,
  depositVoucherTypeLabels,
  formatDepositType,
  type DepositAdjustmentRecord,
  type DepositAdjustmentType,
  type DepositDetail,
  type DepositLedger,
} from "./types/deposit";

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

function DepositTableStatus({ status, label }: { status?: string | null; label?: string | null }) {
  return (
    <Badge
      variant={getDepositStatusVariant(status)}
      className="max-w-full whitespace-normal wrap-break-word px-3 capitalize md:min-w-32"
    >
      {label || status?.replaceAll("_", " ") || "-"}
    </Badge>
  );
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
      cell: ({ row }) => <DepositTableStatus status={row.original.status} />,
    },
  ];
}

export function getDepositAdjustmentColumns(onRefresh: () => void): ColumnDef<typeof dataTableFeatures, DepositAdjustmentRecord, unknown>[] {
  return [
    {
      id: "number",
      header: "#",
      meta: { alignment: "center", numeric: true },
      cell: ({ row, table }) => row.index + (table.options.meta?.firstRowNumber ?? 1),
      enableHiding: false,
    },

    {
      accessorKey: "transaction_date",
      header: "Tanggal Transaksi",
      cell: ({ row }) => formatTanggal(row.original.transaction_date),
    },
    {
      accessorKey: "type",
      header: "Jenis Penyesuaian",
      cell: ({ row }) => depositAdjustmentTypeLabels[row.original.type as DepositAdjustmentType] ?? (row.original.type?.replaceAll("_", " ") || "-"),
    },
    {
      accessorKey: "details",
      header: "Rincian",
      cell: ({ row }) => {
        if (row.original.product) {
          return <span className="wrap-anywhere font-semibold">{row.original.product.name}</span>;
        }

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
      accessorKey: "notes",
      header: "Catatan",
      cell: ({ row }) => <span className="wrap-anywhere">{row.original.notes || "-"}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { alignment: "center" },
      cell: ({ row }) => (
        <DepositTableStatus status={row.original.status} label={row.original.status_label} />
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { alignment: "right" },
      enableHiding: false,
      cell: ({ row: { original: adjustment } }) => (
        <TicketAdjustmentApprovalFooter
          key={adjustment.status}
          document="DepositAdjustment"
          id={adjustment.id}
          referenceNumber={`#${adjustment.id} (${adjustment.deposit_number}, ${formatRupiah(adjustment.amount)})`}
          onRefresh={onRefresh}
          layout="compact"
        />
      ),
    },
  ];
}

export const depositLedgerColumns: ColumnDef<typeof dataTableFeatures, DepositLedger, unknown>[] = [
  {
    id: "number",
    header: "#",
    meta: { alignment: "center", numeric: true },
    cell: ({ row, table }) => row.index + (table.options.meta?.firstRowNumber ?? 1),
    enableHiding: false,
  },
  {
    accessorKey: "transaction_date",
    header: "Tanggal Transaksi",
    cell: ({ row }) => formatDateTime(row.original.transaction_date),
  },
  {
    accessorKey: "transaction_type",
    header: "Jenis Transaksi",
    cell: ({ row }) => formatDepositType(row.original.transaction_type),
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
];
