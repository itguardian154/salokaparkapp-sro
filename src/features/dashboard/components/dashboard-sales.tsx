import { useTable, type ColumnDef, type RowData } from "@tanstack/react-table";
import { CalendarCheck, CalendarDays, Clock, Coins, FileText, Hourglass, Layers, MapPin, Network, ShoppingCart, Target, UserRound, Users, type LucideIcon } from "lucide-react";
import { useMemo } from "react";
import type { DateRange } from "react-day-picker";
import { Link } from "react-router-dom";
import DataTable from "@/components/data-table/data-table";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { formatRupiah } from "@/lib/utils";
import useDashboardSales from "../hooks/use-dashboard-sales";
import { salesAchievementColumns, salesEventColumns, salesRankingColumns } from "../sales-columns";
import type { SalesApprovalBottleneck, SalesEvent, SalesRevenueRanking } from "../types/dashboard-sales";
import DashboardBackground from "./dashboard-background";
import DashboardMetricCard from "./dashboard-metric-card";
import PanelHeading, { dashboardPanelClassName as panelClassName } from "./dashboard-panel-heading";
import OverviewOperationalRow from "./overview-operational-row";
import EventEmptyState from "./event-empty-state";

const numberFormat = new Intl.NumberFormat("id-ID");
const percentageFormat = new Intl.NumberFormat("id-ID", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatAmount = (value: number | null | undefined) => value == null ? "—" : formatRupiah(value);
const formatCount = (value: number | null | undefined) => value == null ? "—" : numberFormat.format(value);

function SalesTable<TData extends RowData>({ data, columns }: { data: TData[]; columns: ColumnDef<typeof dataTableFeatures, TData, unknown>[] }) {
  const table = useTable({ features: dataTableFeatures, data, columns });
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 [&_th]:px-2 [&_th]:py-2 [&_td]:text-xs">
      <DataTable table={table} cellClassName="px-2 py-1.5 text-center tabular-nums whitespace-nowrap" getBodyCellClassName={(id) => id === "name" ? "!text-left" : id === "revenue" ? "!text-right" : ""} />
    </div>
  );
}

function BottleneckList({ data }: { data: SalesApprovalBottleneck[] }) {
  return (
    <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
      {data.map((item, index) => (
        <OverviewOperationalRow
          key={item.department_id}
          index={index}
          group={item.department_name}
          detail={(
            <>
              <Hourglass size={14} className="shrink-0 text-emerald-500" aria-hidden="true" />
              {item.pending_count} Pending
            </>
          )}
          trailing={(
            <span title="Rata-rata Lama" className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-semibold ${item.average_pending_days >= 1 ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"}`}>
              <Clock size={17} aria-hidden="true" />
              {item.average_pending_days} hari
            </span>
          )}
        />
      ))}
    </ul>
  );
}

function RankingPanel({ title, icon, nameHeader, data, viewAllTo }: { title: string; icon: LucideIcon; nameHeader: string; data: SalesRevenueRanking[]; viewAllTo?: string }) {
  const columns = useMemo(() => salesRankingColumns(nameHeader), [nameHeader]);

  return (
    <article className={panelClassName}>
      <PanelHeading title={title} icon={icon} action={viewAllTo && (
        <Link to={viewAllTo} className="inline-block rounded-full px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/60">Lihat Semua</Link>
      )} />
      <SalesTable data={data} columns={columns} />
    </article>
  );
}

function EventPanel({ data, loading, error }: {
  data: SalesEvent[];
  loading: boolean;
  error?: string;
}) {
  return (
    <article className={panelClassName}>
      <div className="flex h-full flex-col">
        <PanelHeading title="Event" icon={CalendarDays} />
        <div className="flex flex-1 flex-col">
          {loading || error ? (
            <p role={error ? "alert" : "status"} className="m-auto px-3 py-6 text-center text-sm text-slate-600 dark:text-slate-300">
              {error ?? "Memuat data Sales…"}
            </p>
          ) : data.length > 0 ? (
            <SalesTable data={data} columns={salesEventColumns} />
          ) : (
            <EventEmptyState />
          )}
        </div>
      </div>
    </article>
  );
}

export default function DashboardSales({ dateRange }: { dateRange: DateRange | undefined }) {
  const { data, loading, error } = useDashboardSales(dateRange);
  const summary = data?.summary;
  const target = summary?.target_vs_realization;
  const achievement = target?.achievement_percentage;
  const progress = Math.min(100, Math.max(0, achievement ?? 0));

  return (
    <DashboardBackground>
      <section aria-label="Ringkasan sales" className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <DashboardMetricCard title="Target vs Realisasi" value={formatAmount(target?.target_amount)} icon={Target} tone="emerald" showGraphic={false} footer={(
          <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex justify-between gap-2"><span>Realisasi</span><strong className="text-slate-900 dark:text-white">{formatAmount(target?.realization_amount)}</strong></div>
            <div className="flex items-center justify-between gap-2"><span>Capaian</span><span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">{achievement == null ? "—" : percentageFormat.format(achievement / 100)}</span></div>
            <div role="progressbar" aria-label="Capaian target" aria-valuenow={achievement == null ? undefined : progress} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )} />
        <DashboardMetricCard title="Invoice Outstanding" value={formatAmount(summary?.invoice_outstanding.amount)} icon={FileText} tone="rose" subtitle={(
          <p className="text-xs text-slate-600 dark:text-slate-300">{formatCount(summary?.invoice_outstanding.invoice_count)} Invoice</p>
        )} />
        <DashboardMetricCard title="SO Pending Approval" value={`${formatCount(summary?.sales_orders_pending_approval)} SO`} icon={ShoppingCart} tone="blue" />
        <DashboardMetricCard title="EO Pending per Dept" value={`${formatCount(summary?.event_orders_pending_by_department)} EO`} icon={CalendarCheck} tone="purple" />
      </section>
      <section className="grid gap-3 lg:grid-cols-2">
        <article className={panelClassName}>
          <PanelHeading title="Bottleneck Approval per Departemen" icon={Network} />
          <BottleneckList data={data?.approval_bottlenecks ?? []} />
        </article>
        <article className={panelClassName}>
          <PanelHeading title="Total Pax & Revenue" icon={Users} />
          <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr] lg:grid-cols-1 xl:grid-cols-[1fr_1.4fr]">
            <DashboardMetricCard title="Total Pax" value={formatCount(summary?.total_pax)} icon={Users} tone="emerald" showGraphic={false} />
            <DashboardMetricCard title="Total Revenue" value={formatAmount(summary?.total_revenue)} icon={Coins} tone="blue" showGraphic={false} />
          </div>
        </article>
      </section>
      <section className="grid gap-3 lg:grid-cols-[1.34fr_1fr]">
        <EventPanel data={data?.event ?? []} loading={loading} error={error} />
        <RankingPanel title="Top Customer" icon={Users} nameHeader="Customer" data={data?.top_customers ?? []} viewAllTo="/customers" />
      </section>
      <section className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-[1.2fr_1fr_1.5fr]">
        <RankingPanel title="Top Area" icon={MapPin} nameHeader="Area" data={data?.top_areas ?? []} viewAllTo="/master/agen" />
        <RankingPanel title="Segmen Achievement" icon={Layers} nameHeader="Segmen" data={data?.segment_achievement ?? []} />
        <article className={`${panelClassName} lg:col-span-2 2xl:col-span-1`}>
          <PanelHeading title="Sales Achievement" icon={UserRound} />
          <SalesTable data={data?.sales_achievement ?? []} columns={salesAchievementColumns} />
        </article>
      </section>
    </DashboardBackground>
  );
}
