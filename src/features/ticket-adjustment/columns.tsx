import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Upload } from "lucide-react";
import type { TicketAdjustmentRow } from "./types";

export function getTicketAdjustmentColumns<TRow extends TicketAdjustmentRow = TicketAdjustmentRow>(
  onUploadProof?: (row: TRow) => void,
): ColumnDef<typeof dataTableFeatures, TRow, unknown>[] {
  const columns: ColumnDef<typeof dataTableFeatures, TRow, unknown>[] = [
    {
      id: "number",
      header: () => <div className="text-center">#</div>,
      cell: ({ row, table }) => (
        <div className="lg:text-center">
          {row.index + (table.options.meta?.firstRowNumber || 1)}
        </div>
      ),
      enableHiding: false,
    },
    {
      accessorKey: "referenceNumber",
      header: "ID",
      enableHiding: false,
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
    {
      accessorKey: "arrivalDate",
      header: "Kedatangan",
      cell: ({ row }) => formatTanggal(row.original.arrivalDate),
    },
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

  if (onUploadProof) {
    columns.push({
      id: "action",
      header: "Action",
      cell: ({ row }) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 rounded-full bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
          onClick={() => onUploadProof(row.original)}
          aria-label={`Upload bukti bayar ${row.original.referenceNumber}`}
        >
          <Upload aria-hidden="true" />
          Upload
        </Button>
      ),
    });
  }

  return columns;
}
