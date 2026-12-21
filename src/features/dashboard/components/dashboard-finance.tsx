import { CalendarCheck, Clock, ClipboardList, Coins, CreditCard, Hourglass, Landmark, Layers, Receipt, UserRound, Users, Wallet, type LucideIcon } from "lucide-react";
import { useState } from "react";
import AppModal from "@/components/base-modal";
import { formatRupiah } from "@/lib/utils";
import { financeSegments, financeSummary, outstandingGroups, paymentsByBank, paymentsByPIC, paymentsByType, type PaymentBreakdown } from "../data/finance-data";
import DashboardBackground from "./dashboard-background";
import DashboardMetricCard from "./dashboard-metric-card";
import DashboardPanelHeading, { dashboardPanelClassName } from "./dashboard-panel-heading";
import OverviewOperationalRow from "./overview-operational-row";

const subtitleClassName = "text-xs text-slate-600 dark:text-slate-300";
const amountBadgeClassName = "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 tabular-nums dark:bg-emerald-950/60 dark:text-emerald-300";
const percentFormat = new Intl.NumberFormat("id-ID", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

function FinanceSummary() {
  return (
    <section aria-label="Ringkasan finance" className="grid gap-3 sm:grid-cols-3 xl:grid-cols-3">
      <DashboardMetricCard title="Total Penjualan" value={formatRupiah(financeSummary.sales)} icon={Coins} tone="emerald" subtitle={(
        <p className={subtitleClassName}>{financeSummary.groupTransactions} Group Transaksi</p>
      )} />
      <DashboardMetricCard title="Total Pembayaran" value={formatRupiah(financeSummary.payments)} icon={Wallet} tone="blue" subtitle={(
        <p className={subtitleClassName}>{financeSummary.paymentCount} Pembayaran</p>
      )} />
      <DashboardMetricCard title="Outstanding (Kekurangan)" value={formatRupiah(financeSummary.outstanding)} icon={Clock} tone="amber" subtitle={(
        <p className={subtitleClassName}>{financeSummary.outstandingGroups} Group</p>
      )} />
      <DashboardMetricCard title="Total Event Order" value={`${financeSummary.totalEO} EO`} icon={ClipboardList} tone="emerald" />
      <DashboardMetricCard title="EO Pending Approval" value={`${financeSummary.pendingEO} EO`} icon={Hourglass} tone="blue" />
      <DashboardMetricCard title="EO Disetujui" value={`${financeSummary.approvedEO} EO`} icon={CalendarCheck} tone="purple" />
    </section>
  );
}

function PaymentPanel({ title, icon, data }: { title: string; icon: LucideIcon; data: PaymentBreakdown[] }) {
  const totals = data.reduce((total, item) => ({
    transactions: total.transactions + item.transactions,
    amount: total.amount + item.amount,
  }), { transactions: 0, amount: 0 });

  return (
    <article className={`${dashboardPanelClassName} flex flex-col`}>
      <DashboardPanelHeading title={title} icon={icon} />
      <ul className="flex-1 divide-y divide-slate-100 dark:divide-slate-800">
        {data.map((item, index) => (
          <OverviewOperationalRow key={item.name} index={index} group={item.name} detail={(
            <>
              <Receipt size={14} className="shrink-0 text-emerald-500" aria-hidden="true" />
              {item.transactions} Transaksi
            </>
          )} trailing={(
            <span className={amountBadgeClassName}>{formatRupiah(item.amount)}</span>
          )} />
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
        <div>
          <p className="text-xs font-semibold">Total</p>
          <p className="text-xs">{totals.transactions} Transaksi</p>
        </div>
        <p className="text-sm font-bold tabular-nums">{formatRupiah(totals.amount)}</p>
      </div>
    </article>
  );
}

const outstandingTotals = outstandingGroups.reduce((total, group) => ({
  sales: total.sales + group.sales,
  paid: total.paid + group.paid,
}), { sales: 0, paid: 0 });

function OutstandingList() {
  return (
    <>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {outstandingGroups.map((group, index) => {
          const outstanding = group.sales - group.paid;
          return (
            <OverviewOperationalRow key={group.name} index={index} group={group.name} detail={(
              <>
                <span>Penjualan {formatRupiah(group.sales)}</span>
                <span aria-hidden="true">·</span>
                <span>Terbayar {formatRupiah(group.paid)}</span>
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
          <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatRupiah(outstandingTotals.sales)}</p>
        </div>
        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <p className="text-xs font-medium">Total Terbayar</p>
          <p className="text-sm font-bold tabular-nums">{formatRupiah(outstandingTotals.paid)}</p>
        </div>
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          <p className="text-xs font-medium">Total Kekurangan</p>
          <p className="text-sm font-bold tabular-nums">{formatRupiah(outstandingTotals.sales - outstandingTotals.paid)}</p>
        </div>
      </div>
    </>
  );
}

function OutstandingPanel() {
  const [open, setOpen] = useState(false);
  const title = "Outstanding per Group (Top 5)";

  return (
    <article className={dashboardPanelClassName}>
      <DashboardPanelHeading title={title} icon={Users} action={(
        <button type="button" className="rounded-full px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/60">Lihat Semua</button>
      )} />
      <OutstandingList />
      <AppModal open={open} onClose={() => setOpen(false)} title={title} icon={<Users size={20} />}>
        <OutstandingList />
      </AppModal>
    </article>
  );
}

const segmentTotal = financeSegments.reduce((total, segment) => total + segment.amount, 0);

function SegmentPieChart() {
  let offset = 0;

  return (
    <svg width={176} height={176} viewBox="0 0 160 160" className="shrink-0" aria-hidden="true">
      {financeSegments.map((segment) => {
        const share = segment.amount / segmentTotal * 100;
        const start = offset;
        offset += share;

        return (
          <circle
            key={segment.name}
            cx={80}
            cy={80}
            r={40}
            fill="none"
            stroke={segment.color}
            strokeWidth={80}
            pathLength={100}
            strokeDasharray={`${share} ${100 - share}`}
            strokeDashoffset={-start}
            transform="rotate(-90 80 80)"
          />
        );
      })}
    </svg>
  );
}

function SegmentPanel() {
  return (
    <article className={`${dashboardPanelClassName} flex flex-col`}>
      <DashboardPanelHeading title="Rekap Penjualan per Segmen" icon={Layers} />
      <div className="flex flex-1 flex-col items-center justify-center py-3">
        <div className="flex w-full flex-wrap items-center justify-center gap-5">
          <figure className="flex shrink-0 flex-col items-center gap-2">
            <SegmentPieChart />
            <figcaption className="text-center">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Penjualan</p>
              <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatRupiah(segmentTotal)}</p>
            </figcaption>
          </figure>
          <div className="min-w-0 max-w-sm flex-1" style={{ flexBasis: 240 }}>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {financeSegments.map((segment) => (
                <li key={segment.name} className="flex items-center gap-2 py-2.5">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{segment.name}</p>
                    <p className="text-xs text-slate-600 tabular-nums dark:text-slate-300">{formatRupiah(segment.amount)}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">{percentFormat.format(segment.amount / segmentTotal)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function DashboardFinance() {
  return (
    <DashboardBackground>
      <FinanceSummary />
      <section aria-label="Rincian pembayaran" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <PaymentPanel title="Pembayaran Berdasarkan Bank" icon={Landmark} data={paymentsByBank} />
        <PaymentPanel title="Pembayaran Berdasarkan Tipe" icon={CreditCard} data={paymentsByType} />
        <PaymentPanel title="Pembayaran Berdasarkan PIC" icon={UserRound} data={paymentsByPIC} />
      </section>
      <section className="grid gap-3 xl:grid-cols-[1.2fr_1fr]">
        <OutstandingPanel />
        <SegmentPanel />
      </section>
    </DashboardBackground>
  );
}
