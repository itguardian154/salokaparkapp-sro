import type { ColumnDef } from "@tanstack/react-table";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { SalesAchievement, SalesEvent, SalesRevenueRanking } from "./types/dashboard-sales";

const numberFormat = new Intl.NumberFormat("id-ID");

export const salesAchievementColumns: ColumnDef<typeof dataTableFeatures, SalesAchievement, unknown>[] = [
  { accessorKey: "rank", header: "#" },
  { accessorKey: "name", header: "Sales Person" },
  { accessorKey: "pax", header: "Pax", cell: ({ row }) => numberFormat.format(row.original.pax) },
  { accessorKey: "revenue", header: "Revenue", cell: ({ row }) => formatRupiah(row.original.revenue) },
  { accessorKey: "spc", header: "Spending per Capita", cell: ({ row }) => row.original.spc == null ? "—" : numberFormat.format(row.original.spc) },
];

export const salesRankingColumns = (
  nameHeader: string,
): ColumnDef<typeof dataTableFeatures, SalesRevenueRanking, unknown>[] => [
  { accessorKey: "rank", header: "#" },
  { accessorKey: "name", header: nameHeader },
  { accessorKey: "pax", header: "Pax" },
  { accessorKey: "revenue", header: "Revenue", cell: ({ row }) => formatRupiah(row.original.revenue) },
];

export const salesEventColumns: ColumnDef<typeof dataTableFeatures, SalesEvent, unknown>[] = [
  { accessorKey: "date", header: "Tanggal", cell: ({ row }) => formatTanggal(row.original.date)},
  { accessorKey: "event_count", header: "Event", cell: ({ row }) => row.original.event_count == null ? "—" : numberFormat.format(row.original.event_count) },
  { accessorKey: "revenue", header: "Revenue", cell: ({ row }) => formatRupiah(row.original.revenue) },
];
