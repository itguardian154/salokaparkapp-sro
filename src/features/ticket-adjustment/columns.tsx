import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Upload } from "lucide-react";
import type { TicketAdjustmentRow } from "./types";

export function getTicketAdjustmentColumns(
  onUploadProof: (row: TicketAdjustmentRow) => void,
): ColumnDef<typeof dataTableFeatures, TicketAdjustmentRow, unknown>[] {
  return [
     {
      id: "number",
      header: () => <div className="text-center">#</div>,
      cell: ({ row }) => <div className="lg:text-center">{row.index + 1}</div>,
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
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => row.original.type || "-",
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
    {
      id: "action",
      header: "Action",
      cell: ({ row }) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onUploadProof(row.original)}
          aria-label={`Upload bukti bayar ${row.original.referenceNumber}`}
        >
          <Upload aria-hidden="true" />
          <span className="hidden md:inline">Upload Bukti Bayar</span>
        </Button>
      ),
    },
  ];
}
