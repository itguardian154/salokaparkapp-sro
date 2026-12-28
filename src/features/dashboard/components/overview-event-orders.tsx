import { useTable } from "@tanstack/react-table";
import { List } from "lucide-react";
import { useMemo, useState } from "react";
import DataTable from "@/components/data-table/data-table";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { overviewEventOrderColumns } from "../columns";
import type { OverviewEventOrder, OverviewStatusOption } from "../types/dashboard-overview";

export default function OverviewEventOrders({ data, status, statusOptions, onStatusChange, loading, error }: {
  data: OverviewEventOrder[];
  status: string;
  statusOptions: OverviewStatusOption[];
  onStatusChange: (value: string) => void;
  loading: boolean;
  error?: string;
}) {
  const [arrivalOrder, setArrivalOrder] = useState<"asc" | "desc">("asc");
  const columns = useMemo(() => overviewEventOrderColumns(arrivalOrder, () => {
    setArrivalOrder((order) => order === "asc" ? "desc" : "asc");
  }), [arrivalOrder]);
  const sortedData = useMemo(() => [...data].sort((first, second) => (
    arrivalOrder === "asc"
      ? first.arrival_date.localeCompare(second.arrival_date)
      : second.arrival_date.localeCompare(first.arrival_date)
  )), [data, arrivalOrder]);
  const table = useTable({ features: dataTableFeatures, data: sortedData, columns });
  const statusLabel = statusOptions.find(({ value }) => value === status)?.label ?? status;

  return (
    <section className="min-w-0 rounded-xl border border-slate-200/70 bg-white/90 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900 dark:text-white">
          <span className="rounded-lg bg-emerald-500 p-1.5 text-white"><List size={17} aria-hidden="true" /></span>
          Daftar Event Order Terbaru
        </h2>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <div className="w-36">
            <Select value={status} onValueChange={(value) => { if (value) onStatusChange(value); }}>
              <SelectTrigger aria-label="Filter status Event Order" className="h-8 rounded-full py-1">
                <SelectValue>{status === "all" ? "Semua Status" : statusLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                <SelectItem value="all">Semua Status</SelectItem>
                {statusOptions.filter(({ value }) => value !== "all").map(({ value, label }) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <div className="min-w-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 [&_th]:px-2 [&_th]:py-2 [&_td]:text-xs">
        {error ? (
          <p role="alert" className="p-4 text-center text-sm">{error}</p>
        ) : (
          <DataTable table={table} loading={loading} cellClassName="px-2 py-1.5 text-center whitespace-nowrap" containerClassName="min-w-[780px]" />
        )}
      </div>

    </section>
  );
}
