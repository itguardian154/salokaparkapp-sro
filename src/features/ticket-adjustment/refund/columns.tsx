import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

export type RefundRow = {
  id: number;
  referenceNumber: string;
  salesPerson: string | null;
  groupName: string | null;
  arrivalDate: string | null;
  amount: number;
  status: string;
};

export const refundNumberHeader = "Nomor Refund";

export const refundColumns: ColumnDef<typeof dataTableFeatures, RefundRow, unknown>[] = [
  {
    id: "number",
    header: "#",
    meta: { alignment: "center", numeric: true },
    cell: ({ row }) => row.index + 1,
    enableHiding: false,
  },
  {
    accessorKey: "referenceNumber",
    header: refundNumberHeader,
    meta: { alignment: "left" },
    enableHiding: false,
    cell: ({ row: { original: refund } }) => (
      <Link
        to={`detail/${refund.id}`}
        state={{ refundNumber: refund.referenceNumber }}
        className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
      >
        {refund.referenceNumber}
      </Link>
    ),
  },
  {
    accessorKey: "salesPerson",
    header: "Sales",
    meta: { alignment: "left" },
    cell: ({ row }) => row.original.salesPerson || "-",
  },
  {
    accessorKey: "groupName",
    header: "Group",
    meta: { alignment: "left" },
    cell: ({ row }) => row.original.groupName || "-",
  },
  {
    accessorKey: "arrivalDate",
    header: "Kedatangan",
    meta: { alignment: "center" },
    cell: ({ row }) => formatTanggal(row.original.arrivalDate),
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
    cell: ({ row }) => (
      <Badge variant="muted" className="capitalize">
        {row.original.status.replaceAll("_", " ") || "-"}
      </Badge>
    ),
  },
];
