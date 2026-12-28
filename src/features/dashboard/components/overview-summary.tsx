import { ArrowUp, CalendarCheck, CheckCircle2, Hourglass, type LucideIcon } from "lucide-react";
import type { OverviewComparison, OverviewSummaryData } from "../types/dashboard-overview";
import DashboardMetricCard from "./dashboard-metric-card";

type MetricCardProps = {
  title: string;
  value: number;
  change: number;
  icon: LucideIcon;
  tone: "emerald" | "blue" | "purple";
};

function MetricCard({ change, ...props }: MetricCardProps) {
  return (
    <DashboardMetricCard {...props} subtitle={(
      <p className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
        <ArrowUp size={14} className="text-emerald-500" aria-hidden="true" />
        {change >= 0 ? "+" : ""}{change} dari periode sebelumnya
      </p>
    )} />
  );
}

export default function OverviewSummary({ summary, comparison }: {
  summary?: OverviewSummaryData;
  comparison?: OverviewComparison;
}) {
  return (
    <section aria-label="Ringkasan event order" className="grid gap-3 sm:grid-cols-3">
      <MetricCard title="Total Event Order" value={summary?.total_event_orders ?? 0} change={comparison?.total_event_orders_change ?? 0} icon={CalendarCheck} tone="emerald" />
      <MetricCard title="Pending Approval" value={summary?.pending_approval ?? 0} change={comparison?.pending_approval_change ?? 0} icon={Hourglass} tone="blue" />
      <MetricCard title="Disetujui" value={summary?.approved ?? 0} change={comparison?.approved_change ?? 0} icon={CheckCircle2} tone="purple" />
    </section>
  );
}
