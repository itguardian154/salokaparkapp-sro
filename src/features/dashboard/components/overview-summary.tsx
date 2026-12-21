import { ArrowUp, CalendarCheck, CheckCircle2, Hourglass, type LucideIcon } from "lucide-react";
import { overviewSummary } from "../data/overview-data";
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
        +{change} dari kemarin
      </p>
    )} />
  );
}

export default function OverviewSummary({ hasData }: { hasData: boolean }) {
  return (
    <section aria-label="Ringkasan event order" className="grid gap-3 sm:grid-cols-3">
      <MetricCard title="Total Event Order" value={hasData ? overviewSummary.total : 0} change={hasData ? overviewSummary.changes.total : 0} icon={CalendarCheck} tone="emerald" />
      <MetricCard title="Pending Approval" value={hasData ? overviewSummary.pending : 0} change={hasData ? overviewSummary.changes.pending : 0} icon={Hourglass} tone="blue" />
      <MetricCard title="Disetujui" value={hasData ? overviewSummary.approved : 0} change={hasData ? overviewSummary.changes.approved : 0} icon={CheckCircle2} tone="purple" />
    </section>
  );
}
