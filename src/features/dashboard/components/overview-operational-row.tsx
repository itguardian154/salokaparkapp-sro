import type { ReactNode } from "react";

type OverviewOperationalRowProps = {
  index: number;
  group: string;
  detail: ReactNode;
  trailing?: ReactNode;
};

export default function OverviewOperationalRow({
  index,
  group,
  detail,
  trailing,
}: OverviewOperationalRowProps) {
  return (
    <li className="flex items-center gap-2 py-1.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white" title={group}>
          {group}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
          {detail}
        </p>
      </div>
      {trailing}
    </li>
  );
}
