import { Clock, Coins, CreditCard, Landmark, Layers, Receipt, UserRound, Users, Wallet, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import AppModal from "@/components/base-modal";
import { formatRupiah } from "@/lib/utils";
import useDashboardDateRange from "../hooks/use-dashboard-date-range";
import { getDashboardFinance } from "../service/dashboard-finance-service";
import type { DashboardFinanceData, FinanceOutstandingBreakdown, FinancePaymentBreakdown, FinanceSegment } from "../types/dashboard-finance";
import DashboardBackground from "./dashboard-background";
import DashboardMetricCard from "./dashboard-metric-card";
import DashboardPanelHeading, { dashboardPanelClassName } from "./dashboard-panel-heading";
import OverviewOperationalRow from "./overview-operational-row";

const subtitleClassName = "text-xs text-slate-600 dark:text-slate-300";
const amountBadgeClassName = "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 tabular-nums dark:bg-emerald-950/60 dark:text-emerald-300";
const percentFormat = new Intl.NumberFormat("id-ID", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const segmentColors = ["#22c55e", "#38a3f5", "#a78bfa"];
const formatAmount = (amount: number | undefined) => amount === undefined ? "—" : formatRupiah(amount);

function FinanceSummary({ summary }: { summary?: DashboardFinanceData["summary"] }) {
  return (
    <section aria-label="Ringkasan finance" className="grid gap-3 sm:grid-cols-3 xl:grid-cols-3">
      <DashboardMetricCard title="Total Penjualan" value={formatAmount(summary?.total_sales.amount)} icon={Coins} tone="emerald" subtitle={(
        <p className={subtitleClassName}>{summary?.total_sales.transaction_count ?? "—"} Group Transaksi</p>
      )} />
      <DashboardMetricCard title="Total Pembayaran" value={formatAmount(summary?.total_payments.amount)} icon={Wallet} tone="blue" subtitle={(
        <p className={subtitleClassName}>{summary?.total_payments.transaction_count ?? "—"} Pembayaran</p>
      )} />
      <DashboardMetricCard title="Outstanding (Kekurangan)" value={formatAmount(summary?.outstanding.amount)} icon={Clock} tone="amber" subtitle={(
        <p className={subtitleClassName}>{summary?.outstanding.group_count ?? "—"} Group</p>
      )} />
    </section>
  );
}

function PaymentPanel({ title, icon, data }: { title: string; icon: LucideIcon; data?: FinancePaymentBreakdown }) {
  return (
    <article className={`${dashboardPanelClassName} flex flex-col`}>
      <DashboardPanelHeading title={title} icon={icon} />
      <ul className="flex-1 divide-y divide-slate-100 dark:divide-slate-800">
        {data?.items.map((item, index) => (
          <OverviewOperationalRow key={item.name} index={index} group={item.name} detail={(
            <>
              <Receipt size={14} className="shrink-0 text-emerald-500" aria-hidden="true" />
              {item.transaction_count} Transaksi
            </>
          )} trailing={(
            <span className={amountBadgeClassName}>{formatRupiah(item.amount)}</span>
          )} />
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
        <div>
          <p className="text-xs font-semibold">Total</p>
          <p className="text-xs">{data?.total.transaction_count ?? "—"} Transaksi</p>
        </div>
        <p className="text-sm font-bold tabular-nums">{formatAmount(data?.total.amount)}</p>
      </div>
    </article>
  );
}

function OutstandingList({ data, limit }: { data?: FinanceOutstandingBreakdown; limit?: number }) {
  const groups = data?.items.slice(0, limit) ?? [];
  return (
    <>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {groups.map((group, index) => {
          const outstanding = group.outstanding_amount;
          return (
            <OverviewOperationalRow key={group.group_name} index={index} group={group.group_name} detail={(
              <>
                <span>Penjualan {formatRupiah(group.sales_amount)}</span>
                <span aria-hidden="true">·</span>
                <span>Terbayar {formatRupiah(group.paid_amount)}</span>
              </>
            )} trailing={(
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-[10px] text-slate-500 dark:text-slate-400">Kekurangan</span>
                <span className={outstanding === 0 ? amountBadgeClassName : "inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 tabular-nums dark:bg-amber-950/50 dark:text-amber-300"}>
                  {formatRupiah(outstanding)}
                </span>
              </div>
            )} />
          );
        })}
      </ul>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Total Penjualan</p>
          <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatAmount(data?.total_sales)}</p>
        </div>
        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <p className="text-xs font-medium">Total Terbayar</p>
          <p className="text-sm font-bold tabular-nums">{formatAmount(data?.total_paid)}</p>
        </div>
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          <p className="text-xs font-medium">Total Kekurangan</p>
          <p className="text-sm font-bold tabular-nums">{formatAmount(data?.total_outstanding)}</p>
        </div>
      </div>
    </>
  );
}

function OutstandingPanel({ data }: { data?: FinanceOutstandingBreakdown }) {
  const [open, setOpen] = useState(false);
  const title = "Outstanding per Group (Top 5)";

  return (
    <article className={dashboardPanelClassName}>
      <DashboardPanelHeading title={title} icon={Users} action={(
        <button type="button" onClick={() => setOpen(true)} className="rounded-full px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/60">Lihat Semua</button>
      )} />
      <OutstandingList data={data} limit={5} />
      <AppModal open={open} onClose={() => setOpen(false)} title="Outstanding per Group" icon={<Users size={20} />}>
        <OutstandingList data={data} />
      </AppModal>
    </article>
  );
}

type SegmentSlice = FinanceSegment & { color: string; start: number; share: number };

function SegmentPieChart({ slices }: { slices: SegmentSlice[] }) {
  return (
    <svg width={176} height={176} viewBox="0 0 160 160" className="shrink-0" aria-hidden="true">
      {slices.filter(({ share }) => share > 0).map(({ segment_name, color, start, share }) => (
          <circle
            key={segment_name}
            cx={80}
            cy={80}
            r={40}
            fill="none"
            stroke={color}
            strokeWidth={80}
            pathLength={100}
            strokeDasharray={`${share} ${100 - share}`}
            strokeDashoffset={-start}
            transform="rotate(-90 80 80)"
          />
      ))}
    </svg>
  );
}

function SegmentPanel({ data }: { data?: FinanceSegment[] }) {
  const segmentTotal = data?.reduce((total, segment) => total + segment.sales_amount, 0);
  const chartTotal = data?.reduce((total, segment) => total + Math.max(0, segment.sales_amount), 0) ?? 0;
  const slices: SegmentSlice[] = [];
  let offset = 0;

  for (const segment of data ?? []) {
    const share = chartTotal > 0 ? Math.max(0, segment.sales_amount) / chartTotal * 100 : 0;
    const color = segmentColors[slices.length % segmentColors.length];
    slices.push({ ...segment, color, start: offset, share });
    offset += share;
  }

  return (
    <article className={`${dashboardPanelClassName} flex flex-col`}>
      <DashboardPanelHeading title="Rekap Penjualan per Segmen" icon={Layers} />
      <div className="flex flex-1 flex-col items-center justify-center py-3">
        <div className="flex w-full flex-wrap items-center justify-center gap-5">
          <figure className="flex shrink-0 flex-col items-center gap-2">
            <SegmentPieChart slices={slices} />
            <figcaption className="text-center">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Penjualan</p>
              <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatAmount(segmentTotal)}</p>
            </figcaption>
          </figure>
          <div className="min-w-0 max-w-sm flex-1" style={{ flexBasis: 240 }}>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {slices.map((segment) => (
                <li key={segment.segment_name} className="flex items-center gap-2 py-2.5">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{segment.segment_name}</p>
                    <p className="text-xs text-slate-600 tabular-nums dark:text-slate-300">{formatRupiah(segment.sales_amount)}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">{percentFormat.format(segment.share_percentage / 100)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function DashboardFinance({ dateRange }: { dateRange: DateRange | undefined }) {
  const { data, loading, error } = useDashboardDateRange(dateRange, getDashboardFinance, "Gagal memuat data Finance.");

  return (
    <DashboardBackground>
      {loading && <p role="status" className="sr-only">Memuat data Finance…</p>}
      {error && <p role="alert" className={subtitleClassName}>{error}</p>}
      <FinanceSummary summary={data?.summary} />
      <section aria-label="Rincian pembayaran" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <PaymentPanel title="Pembayaran Berdasarkan Bank" icon={Landmark} data={data?.payments_by_bank} />
        <PaymentPanel title="Pembayaran Berdasarkan Tipe" icon={CreditCard} data={data?.payments_by_type} />
        <PaymentPanel title="Pembayaran Berdasarkan PIC" icon={UserRound} data={data?.payments_by_pic} />
      </section>
      <section className="grid gap-3 xl:grid-cols-[1.2fr_1fr]">
        <OutstandingPanel data={data?.outstanding_by_group} />
        <SegmentPanel data={data?.sales_by_segment} />
      </section>
    </DashboardBackground>
  );
}
