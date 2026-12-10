import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Link, type LinkProps } from "react-router-dom";
import type { TicketAdjustmentRow } from "./types";

type TicketAdjustmentColumnOptions<TRow extends TicketAdjustmentRow> = {
  referenceHeader: string;
  getReferenceLink?: (row: TRow) => Pick<LinkProps, "to" | "state">;
  firstRowNumber?: number;
  arrivalColumns?: ColumnDef<typeof dataTableFeatures, TRow, unknown>[];
};

export function getTicketAdjustmentColumns<TRow extends TicketAdjustmentRow = TicketAdjustmentRow>(
  { referenceHeader, getReferenceLink, firstRowNumber = 1, arrivalColumns }: TicketAdjustmentColumnOptions<TRow>,
): ColumnDef<typeof dataTableFeatures, TRow, unknown>[] {
  return [
    {
      id: "number",
      header: "#",
      cell: ({ row }) => <div className="tabular-nums lg:text-center">{firstRowNumber + row.index}</div>,
      enableHiding: false,
    },
    {
      accessorKey: "referenceNumber",
      header: referenceHeader,
      enableHiding: false,
      cell: ({ row }) => {
        if (!getReferenceLink) return row.original.referenceNumber;

        return (
          <Link
            {...getReferenceLink(row.original)}
            className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            {row.original.referenceNumber}
          </Link>
        );
      },
    },
    {
      accessorKey: "salesPerson",
      header: "Sales",
      cell: ({ row }) => row.original.salesPerson || "-",
    },
    {
      accessorKey: "groupName",
      header: "Group",
      cell: ({ row }) => row.original.groupName || "-",
    },
    ...(arrivalColumns ?? [{
      accessorKey: "arrivalDate",
      header: "Kedatangan",
      cell: ({ row }) => formatTanggal(row.original.arrivalDate),
    }]),
    {
      accessorKey: "amount",
      header: "Nominal",
      cell: ({ row }) => formatRupiah(row.original.amount),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant="muted" className="capitalize">
          {row.original.status.replaceAll("_", " ") || "-"}
        </Badge>
      ),
    },
  ];
}
