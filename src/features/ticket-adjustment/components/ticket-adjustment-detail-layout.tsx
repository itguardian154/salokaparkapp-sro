import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import { Button } from "@/components/ui/button";
import type { ComponentProps, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useErrorToast } from "../hooks/use-error-toast";

type TicketAdjustmentDetailLayoutProps = Pick<
  ComponentProps<typeof DetailPageLayout>,
  "icon" | "title" | "subtitle" | "footer" | "children"
> & {
  listPath: string;
  loadingText?: string;
  error?: string;
  errorAsToast?: boolean;
  onRetry?: () => void;
};

export default function TicketAdjustmentDetailLayout({
  icon,
  title,
  subtitle,
  footer,
  children,
  listPath,
  loadingText,
  error,
  errorAsToast = false,
  onRetry,
}: TicketAdjustmentDetailLayoutProps) {
  const navigate = useNavigate();
  useErrorToast(errorAsToast ? error : undefined);

  return (
    <DetailPageLayout
      icon={icon}
      title={title}
      subtitle={subtitle}
      onClose={() => navigate(listPath)}
      footer={footer}
    >
      {error ? (
        !errorAsToast && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30">
            <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
            {onRetry && (
              <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                Coba Lagi
              </Button>
            )}
          </div>
        )
      ) : loadingText ? (
        <div role="status" className="flex min-h-[250px] flex-col items-center justify-center gap-3">
          <div aria-hidden="true" className="size-8 animate-spin rounded-full border-4 border-primer-60 border-t-transparent" />
          <p className="text-sm text-muted-foreground">{loadingText}</p>
        </div>
      ) : children}
    </DetailPageLayout>
  );
}

export function TicketAdjustmentDetailFields({
  fields,
}: {
  fields: readonly (readonly [label: string, value: ReactNode])[];
}) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0 space-y-1">
          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </dt>
          <dd className="wrap-break-word text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
            {value == null || value === "" ? "-" : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
