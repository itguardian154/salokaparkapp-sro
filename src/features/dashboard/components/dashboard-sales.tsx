import { Tabs } from "@base-ui/react/tabs";
import { useTable, type ColumnDef, type RowData } from "@tanstack/react-table";
import { CalendarCheck, CalendarDays, Clock, Coins, FileText, Hourglass, Layers, MapPin, Network, ShoppingCart, Target, UserRound, Users, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import AppModal from "@/components/base-modal";
import DataTable from "@/components/data-table/data-table";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { formatRupiah } from "@/lib/utils";
import { approvalBottlenecks, salesAchievements, salesSummary, segmentAchievements, topAreas, topCustomers, type RevenueRanking } from "../data/sales-data";
import DashboardBackground from "./dashboard-background";
import DashboardMetricCard from "./dashboard-metric-card";
import PanelHeading, { dashboardPanelClassName as panelClassName } from "./dashboard-panel-heading";
import OverviewOperationalRow from "./overview-operational-row";
import EventEmptyState from "./event-empty-state";

const numberFormat = new Intl.NumberFormat("id-ID");
const percentageFormat = new Intl.NumberFormat("id-ID", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const achievement = salesSummary.revenue / salesSummary.target;

function SalesTable<TData extends RowData>({ data, columns }: { data: TData[]; columns: ColumnDef<typeof dataTableFeatures, TData, unknown>[] }) {
  const table = useTable({ features: dataTableFeatures, data, columns });
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 [&_th]:px-2 [&_th]:py-2 [&_td]:text-xs">
      <DataTable table={table} cellClassName="px-2 py-1.5 text-center tabular-nums whitespace-nowrap" getBodyCellClassName={(id) => id === "name" ? "!text-left" : id === "revenue" ? "!text-right" : ""} />
    </div>
  );
}

function BottleneckList() {
  return (
    <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
      {approvalBottlenecks.map((item, index) => (
        <OverviewOperationalRow
          key={item.department}
          index={index}
          group={item.department}
          detail={(
            <>
              <Hourglass size={14} className="shrink-0 text-emerald-500" aria-hidden="true" />
              {item.pending} Pending
            </>
          )}
          trailing={(
            <span title="Rata-rata Lama" className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-semibold ${item.days >= 1 ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"}`}>
              <Clock size={17} aria-hidden="true" />
              {numberFormat.format(item.days)} hari
            </span>
          )}
        />
      ))}
    </ul>
  );
}

const achievementColumns: ColumnDef<typeof dataTableFeatures, (typeof salesAchievements)[number], unknown>[] = [
  { id: "numbering", header: "#", cell: ({ row }) => row.index + 1 },
  { accessorKey: "name", header: "Sales Person" },
  { accessorKey: "pax", header: "Pax", cell: ({ row }) => numberFormat.format(row.original.pax) },
  { accessorKey: "revenue", header: "Revenue", cell: ({ row }) => formatRupiah(row.original.revenue) },
  { accessorKey: "spc", header: "Spc", cell: ({ row }) => numberFormat.format(row.original.spc) },
];

function RankingPanel({ title, icon, nameHeader, data, showAll = false }: { title: string; icon: LucideIcon; nameHeader: string; data: RevenueRanking[]; showAll?: boolean }) {
  const [open, setOpen] = useState(false);
  const columns = useMemo<ColumnDef<typeof dataTableFeatures, RevenueRanking, unknown>[]>(() => [
    { id: "numbering", header: "#", cell: ({ row }) => row.index + 1 },
    { accessorKey: "name", header: nameHeader },
     { accessorKey: "pax", header: "Pax" },
    { accessorKey: "revenue", header: "Revenue", cell: ({ row }) => formatRupiah(row.original.revenue) },
  ], [nameHeader]);

  return (
    <article className={panelClassName}>
      <PanelHeading title={title} icon={icon} action={showAll && (
        <button type="button" className="rounded-full px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/60">Lihat Semua</button>
      )} />
      <SalesTable data={data} columns={columns} />
      {showAll && (
        <AppModal open={open} onClose={() => setOpen(false)} title={title}>
          <SalesTable data={data} columns={columns} />
        </AppModal>
      )}
    </article>
  );
}

const periods = ["Tahunan", "Bulanan", "Mingguan", "Harian"];

function EventPanel() {
  return (
    <article className={panelClassName}>
      <Tabs.Root defaultValue="Bulanan" className="flex h-full flex-col">
        <PanelHeading title="Event" icon={CalendarDays} action={(
          <Tabs.List aria-label="Periode event" className="flex flex-wrap gap-1 rounded-full border border-slate-200 bg-slate-50 p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            {periods.map((period) => (
              <Tabs.Tab key={period} value={period} className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 data-active:bg-emerald-500 data-active:text-white dark:text-slate-300 dark:hover:bg-slate-700 dark:data-active:bg-emerald-600 dark:data-active:text-white">{period}</Tabs.Tab>
            ))}
          </Tabs.List>
        )} />
        {periods.map((period) => (
          <Tabs.Panel key={period} value={period} className="flex flex-1 flex-col">
            <EventEmptyState />
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </article>
  );
}

export default function DashboardSales() {
  return (
    <DashboardBackground>
      <section aria-label="Ringkasan sales" className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <DashboardMetricCard title="Target vs Realisasi" value={formatRupiah(salesSummary.target)} icon={Target} tone="emerald" showGraphic={false} footer={(
          <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex justify-between gap-2"><span>Realisasi</span><strong className="text-slate-900 dark:text-white">{formatRupiah(salesSummary.revenue)}</strong></div>
            <div className="flex items-center justify-between gap-2"><span>Capaian</span><span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">{percentageFormat.format(achievement)}</span></div>
            <div role="progressbar" aria-label="Capaian target" aria-valuenow={achievement * 100} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${achievement * 100}%` }} />
            </div>
          </div>
        )} />
        <DashboardMetricCard title="Invoice Outstanding" value={formatRupiah(salesSummary.outstanding)} icon={FileText} tone="rose" subtitle={(
          <p className="text-xs text-slate-600 dark:text-slate-300">{salesSummary.invoices} Invoice</p>
        )} />
        <DashboardMetricCard title="SO Pending Approval" value={`${salesSummary.pendingSO} SO`} icon={ShoppingCart} tone="blue" />
        <DashboardMetricCard title="EO Pending per Dept" value={`${salesSummary.pendingEO} EO`} icon={CalendarCheck} tone="purple" />
      </section>
      <section className="grid gap-3 lg:grid-cols-2">
        <article className={panelClassName}>
          <PanelHeading title="Bottleneck Approval per Departemen" icon={Network} />
          <BottleneckList />
        </article>
        <article className={panelClassName}>
          <PanelHeading title="Total Pax & Revenue" icon={Users} />
          <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr] lg:grid-cols-1 xl:grid-cols-[1fr_1.4fr]">
            <DashboardMetricCard title="Total Pax" value={numberFormat.format(salesSummary.pax)} icon={Users} tone="emerald" showGraphic={false} />
            <DashboardMetricCard title="Total Revenue" value={formatRupiah(salesSummary.revenue)} icon={Coins} tone="blue" showGraphic={false} />
          </div>
        </article>
      </section>
      <section className="grid gap-3 lg:grid-cols-[1.34fr_1fr]">
        <EventPanel />
        <RankingPanel title="Top Customer" icon={Users} nameHeader="Customer" data={topCustomers} showAll />
      </section>
      <section className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-[1.2fr_1fr_1.5fr]">
        <RankingPanel title="Top Area" icon={MapPin} nameHeader="Area" data={topAreas} showAll />
        <RankingPanel title="Segmen Achievement" icon={Layers} nameHeader="Segmen" data={segmentAchievements} />
        <article className={`${panelClassName} lg:col-span-2 2xl:col-span-1`}>
          <PanelHeading title="Sales Achievement" icon={UserRound} />
          <SalesTable data={salesAchievements} columns={achievementColumns} />
        </article>
      </section>
    </DashboardBackground>
  );
}
