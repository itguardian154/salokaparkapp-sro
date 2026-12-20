import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import { formatTanggal } from "@/lib/utils";
import type { EventOrder, EventOrderStatus } from "./data/overview-data";

const statusStyles: Record<EventOrderStatus, string> = {
  Approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  Pending: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  Process: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  Draft: "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
};

export const overviewEventOrderColumns = (
  onDetail: (order: EventOrder) => void,
): ColumnDef<typeof dataTableFeatures, EventOrder, unknown>[] => [
  { id: "numbering", header: "#", cell: ({ row }) => row.index + 1 },
  { accessorKey: "number", header: "No. EO" },
  { accessorKey: "eventDate", header: "Tanggal EO", cell: ({ row }) => formatTanggal(row.original.eventDate) },
  { accessorKey: "group", header: "Nama Group" },
  { accessorKey: "arrivalDate", header: "Tanggal Kedatangan", cell: ({ row }) => formatTanggal(row.original.arrivalDate) },
  { accessorKey: "pax", header: "Pax" },
  { accessorKey: "gate", header: "Open Gate" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[row.original.status]}`}>
        <span className="size-2 rounded-full bg-current" aria-hidden="true" />
        {row.original.status}
      </span>
    ),
  },
  {
    id: "actions",
    header: "Aksi",
    cell: ({ row }) => (
      <Button type="button" variant="outline" size="sm" className="h-7 gap-1 rounded-full px-3 text-xs" onClick={() => onDetail(row.original)}>
        Detail <ChevronRight size={14} aria-hidden="true" />
      </Button>
    ),
  },
];
