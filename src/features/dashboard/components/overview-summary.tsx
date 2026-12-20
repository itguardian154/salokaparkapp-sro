import { ArrowUp, CalendarCheck, CheckCircle2, Clock, Hourglass, type LucideIcon } from "lucide-react";
import { overviewSummary } from "../data/overview-data";

const metricStyles = {
  emerald: {
    card: "from-white to-emerald-50 dark:from-slate-900 dark:to-emerald-950/40",
    icon: "bg-emerald-100 text-emerald-500 dark:bg-emerald-900/50 dark:text-emerald-300",
    graphic: "bg-emerald-400",
  },
  blue: {
    card: "from-white to-sky-50 dark:from-slate-900 dark:to-sky-950/40",
    icon: "bg-sky-100 text-sky-500 dark:bg-sky-900/50 dark:text-sky-300",
    graphic: "bg-sky-400",
  },
  purple: {
    card: "from-white to-violet-50 dark:from-slate-900 dark:to-violet-950/40",
    icon: "bg-violet-100 text-violet-500 dark:bg-violet-900/50 dark:text-violet-300",
    graphic: "bg-violet-400",
  },
};

type MetricCardProps = {
  title: string;
  value: number;
  change: number;
  icon: LucideIcon;
  tone: keyof typeof metricStyles;
};

function MetricCard({ title, value, change, icon: Icon, tone }: MetricCardProps) {
  const style = metricStyles[tone];

  return (
    <article className={`relative flex min-w-0 items-center gap-3 overflow-hidden rounded-xl border border-white/80 bg-gradient-to-br p-3 shadow-sm dark:border-slate-700 ${style.card}`}>
      <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${style.icon}`}>
        <Icon size={28} strokeWidth={2.2} aria-hidden="true" />
      </div>
      <div className="relative z-10 min-w-0">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        <p className="text-2xl font-bold leading-tight tracking-tight text-slate-950 tabular-nums dark:text-white">{value}</p>
        <p className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
          <ArrowUp size={14} className="text-emerald-500" aria-hidden="true" />
          +{change} dari kemarin
        </p>
      </div>
      <div className="pointer-events-none absolute right-3 bottom-3 hidden items-end gap-1.5 opacity-60 xl:flex" aria-hidden="true">
        {tone === "blue" ? (
          <Clock size={42} className="text-sky-300 dark:text-sky-700" />
        ) : (
          [12, 19, 26, 35].map((height) => (
            <span key={height} className={`w-2 rounded-full ${style.graphic}`} style={{ height }} />
          ))
        )}
      </div>
    </article>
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
