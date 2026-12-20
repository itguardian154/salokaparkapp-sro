import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";
import type { DepositSourceRecord } from "./types/deposit";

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

export function getDepositColumns(): ColumnDef<typeof dataTableFeatures, DepositSourceRecord, unknown>[] {
  return [
    {
      id: "number",
      header: "#",
      meta: { alignment: "center", numeric: true },
      cell: ({ row }) => row.index + 1,
      enableHiding: false,
    },
    {
      accessorKey: "deposit_number",
      header: depositNumberHeader,
      enableHiding: false,
      cell: ({ row }) => (
        <Link
          to={`detail/${row.original.deposit_id}`}
          className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          {row.original.deposit_number}
        </Link>
      ),
    },
    {
      accessorKey: "sales_order_number",
      header: "Sales Order",
     
      cell: ({ row }) => row.original.sales_order_number || "-",
    },
    {
      accessorKey: "tickets",
      header: "Total Tiket",
      meta: { alignment: "center", numeric: true },
      cell: ({ row }) => row.original.tickets?.length.toLocaleString("id-ID") ?? "-",
    },
    {
      accessorKey: "amount",
      header: "Nominal",
      meta: { alignment: "right", numeric: true },
      cell: ({ row }) => formatRupiah(row.original.amount),
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { alignment: "center" },
      cell: ({ row: { original: source } }) => (
        <Badge
          variant={getDepositStatusVariant(source.status)}
          className="max-w-full whitespace-normal wrap-break-word px-3 capitalize md:min-w-48"
        >
          {source.status_label || source.status?.replaceAll("_", " ") || "-"}
        </Badge>
      ),
    },
  ];
}
