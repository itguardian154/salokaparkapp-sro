import { useMemo, useState } from "react";
import { useTable } from "@tanstack/react-table";
import { List } from "lucide-react";
import AppModal from "@/components/base-modal";
import DataTable from "@/components/data-table/data-table";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatTanggal } from "@/lib/utils";
import { overviewEventOrderColumns } from "../columns";
import { recentEventOrders, type EventOrder } from "../data/overview-data";

const statuses = ["Approved", "Pending", "Process", "Draft"];

export default function OverviewEventOrders({ hasData }: { hasData: boolean }) {
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<EventOrder | null>(null);
  const columns = useMemo(() => overviewEventOrderColumns(), []);
  const data = useMemo(() => {
    if (!hasData) return [];
    return recentEventOrders;
  }, [hasData, status]);
  const table = useTable({ features: dataTableFeatures, data, columns });

  return (
    <section className="min-w-0 rounded-xl border border-slate-200/70 bg-white/90 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900 dark:text-white">
          <span className="rounded-lg bg-emerald-500 p-1.5 text-white"><List size={17} aria-hidden="true" /></span>
          Daftar Event Order Terbaru
        </h2>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <div className="w-36">
            <Select value={status} onValueChange={(value) => { if (value) setStatus(value); }}>
              <SelectTrigger aria-label="Filter status Event Order" className="h-8 rounded-full py-1">
                <SelectValue>{status === "all" ? "Semua Status" : status}</SelectValue>
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                <SelectItem value="all">Semua Status</SelectItem>
                {statuses.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <div className="min-w-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 [&_th]:px-2 [&_th]:py-2 [&_td]:text-xs">
        <DataTable table={table} cellClassName="px-2 py-1.5 text-center whitespace-nowrap" containerClassName="min-w-[780px]" />
      </div>

      <AppModal open={selected !== null} onClose={() => setSelected(null)} title={selected?.number ?? "Detail Event Order"}>
        {selected && (
          <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
            <dt>Nama Group</dt><dd className="font-medium">{selected.group}</dd>
            <dt>Tanggal EO</dt><dd>{formatTanggal(selected.eventDate)}</dd>
            <dt>Tanggal Kedatangan</dt><dd>{formatTanggal(selected.arrivalDate)}</dd>
            <dt>Pax</dt><dd>{selected.pax}</dd>
            <dt>Open Gate</dt><dd>{selected.gate}</dd>
            <dt>Status</dt><dd>{selected.status}</dd>
          </dl>
        )}
      </AppModal>
    </section>
  );
}
