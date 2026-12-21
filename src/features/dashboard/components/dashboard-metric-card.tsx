import { Clock, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const metricStyles = {
  emerald: {
    card: "from-white to-emerald-50 dark:from-slate-900 dark:to-emerald-950/40",
    icon: "bg-emerald-100 text-emerald-500 dark:bg-emerald-900/50 dark:text-emerald-300",
    graphic: "bg-emerald-400",
  },
  rose: {
    card: "from-white to-rose-50 dark:from-slate-900 dark:to-rose-950/40",
    icon: "bg-rose-100 text-rose-500 dark:bg-rose-900/50 dark:text-rose-300",
    graphic: "bg-rose-400",
  },
  amber: {
    card: "from-white to-amber-50 dark:from-slate-900 dark:to-amber-950/40",
    icon: "bg-amber-100 text-amber-500 dark:bg-amber-900/50 dark:text-amber-300",
    graphic: "bg-amber-400",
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
  value: string | number;
  icon: LucideIcon;
  tone: keyof typeof metricStyles;
  subtitle?: ReactNode;
  footer?: ReactNode;
  showGraphic?: boolean;
};

export default function DashboardMetricCard({ title, value, icon: Icon, tone, subtitle, footer, showGraphic = true }: MetricCardProps) {
  const style = metricStyles[tone];

  return (
    <article className={`relative flex min-w-0 flex-col justify-center overflow-hidden rounded-xl border border-white/80 bg-gradient-to-br p-3 shadow-sm dark:border-slate-700 ${style.card}`}>
      <div className="relative z-10 flex min-w-0 items-center gap-3">
        <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${style.icon}`}>
          <Icon size={28} strokeWidth={2.2} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-2xl font-bold leading-tight tracking-tight text-slate-950 tabular-nums dark:text-white">{value}</p>
          {subtitle}
        </div>
      </div>
      {footer}
      {showGraphic && (
        <div className="pointer-events-none absolute right-3 bottom-3 hidden items-end gap-1.5 opacity-60 xl:flex" aria-hidden="true">
          {tone === "blue" ? (
            <Clock size={42} className="text-sky-300 dark:text-sky-700" />
          ) : (
            [12, 19, 26, 35].map((height) => (
              <span key={height} className={`w-2 rounded-full ${style.graphic}`} style={{ height }} />
            ))
          )}
        </div>
      )}
    </article>
  );
}
