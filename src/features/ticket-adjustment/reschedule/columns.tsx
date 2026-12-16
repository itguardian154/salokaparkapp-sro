import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

export type RescheduleRow = {
  id: number;
  referenceNumber: string;
  groupName: string | null;
  arrivalDate: string | null;
  rescheduleDate: string;
  ticketCount: number | null;
  status: string;
};

export const rescheduleNumberHeader = "Nomor Reschedule";

export function getRescheduleColumns(
  firstRowNumber: number,
): ColumnDef<typeof dataTableFeatures, RescheduleRow, unknown>[] {
  return [
    {
      id: "number",
      header: "#",
      meta: { alignment: "center", numeric: true },
      cell: ({ row }) => firstRowNumber + row.index,
      enableHiding: false,
    },
    {
      accessorKey: "referenceNumber",
      header: rescheduleNumberHeader,
      meta: { alignment: "left" },
      enableHiding: false,
      cell: ({ row: { original: reschedule } }) => (
        <Link
          to={`detail/${reschedule.id}`}
          className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          {reschedule.referenceNumber}
        </Link>
      ),
    },
    {
      accessorKey: "groupName",
      header: "Group",
      meta: { alignment: "left" },
      cell: ({ row }) => row.original.groupName || "-",
    },
    {
      accessorKey: "ticketCount",
      header: "Qty Ticket Reschedule",
      meta: { alignment: "center", numeric: true },
      cell: ({ row }) => row.original.ticketCount ?? "-",
    },
    {
      accessorKey: "arrivalDate",
      header: "Tanggal Kedatangan",
      meta: { alignment: "center" },
      cell: ({ row }) => formatTanggal(row.original.arrivalDate),
    },
    {
      accessorKey: "rescheduleDate",
      header: "Tanggal Reschedule",
      meta: { alignment: "center" },
      cell: ({ row }) => formatTanggal(row.original.rescheduleDate),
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
}
