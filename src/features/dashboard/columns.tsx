import type { ColumnDef } from "@tanstack/react-table";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import { formatTanggal } from "@/lib/utils";
import OverviewStatusBadge from "./components/overview-status-badge";
import type { OverviewEventOrder } from "./types/dashboard-overview";

export const overviewEventOrderColumns = (
  arrivalOrder: "asc" | "desc",
  toggleArrivalOrder: () => void,
): ColumnDef<typeof dataTableFeatures, OverviewEventOrder, unknown>[] => [
  { id: "numbering", header: "#", cell: ({ row }) => row.index + 1 },
  { accessorKey: "event_order_id", header: "No. EO" },
  { accessorKey: "event_order_date", header: "Tanggal EO", cell: ({ row }) => formatTanggal(row.original.event_order_date) },
  { accessorKey: "group_name", header: "Nama Group" },
  {
    accessorKey: "arrival_date",
    header: () => {
      const SortIcon = arrivalOrder === "asc" ? ArrowUp : ArrowDown;
      return (
        <button
          type="button"
          onClick={toggleArrivalOrder}
          className="inline-flex cursor-pointer items-center gap-1"
          aria-label={`Tanggal Kedatangan, urutan ${arrivalOrder === "asc" ? "terlama ke terbaru" : "terbaru ke terlama"}. Klik untuk membalik urutan.`}
        >
          Tanggal Kedatangan <SortIcon size={12} aria-hidden="true" />
        </button>
      );
    },
    cell: ({ row }) => formatTanggal(row.original.arrival_date),
  },
  { accessorKey: "pax", header: "Pax" },
  { accessorKey: "open_gate", header: "Open Gate", cell: ({ row }) => row.original.open_gate ? `${row.original.open_gate.slice(0, 5)} WIB` : "—" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <OverviewStatusBadge status={row.original.status} label={row.original.display_status || row.original.status_label} />
    ),
  },
];
