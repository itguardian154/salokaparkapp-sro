import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export const dashboardPanelClassName = "min-w-0 rounded-xl border border-slate-200/70 bg-white/90 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900";

export default function DashboardPanelHeading({ title, icon: Icon, action }: { title: string; icon: LucideIcon; action?: ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
      <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900 dark:text-white">
        <Icon size={22} className="shrink-0 text-emerald-500" aria-hidden="true" />
        {title}
      </h2>
      {action}
    </div>
  );
}
