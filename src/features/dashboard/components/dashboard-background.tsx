import type { ReactNode } from "react";

export default function DashboardBackground({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-full overflow-hidden bg-gradient-to-br from-slate-100 via-sky-50 to-emerald-50 px-3 py-3 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/40 md:px-4">
      <div aria-hidden="true" className="pointer-events-none absolute -top-36 -right-32 -z-10 h-80 w-3/4 -rotate-12 rounded-[45%] bg-emerald-200/50 dark:bg-emerald-900/30" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-44 -left-32 -z-10 h-80 w-96 rotate-12 rounded-[45%] bg-emerald-200/50 dark:bg-emerald-900/30" />
      <div className="mx-auto max-w-[1600px] space-y-3">{children}</div>
    </div>
  );
}
