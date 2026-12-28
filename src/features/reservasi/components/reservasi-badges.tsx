import { Badge } from "@/components/ui/badge";

export function BookingTypeBadge({ bookingType }: { bookingType: string }) {
  const color = bookingType.trim().toLowerCase() === "travel"
    ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
    : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";

  return (
    <span className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${color}`}>
      {bookingType}
    </span>
  );
}

export function ReservasiStatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label: string;
  className?: string;
}) {
  const statusValue = status?.trim().toLowerCase();
  const variant = statusValue === "waiting_sales_spv_or_manager"
    ? "amber"
    : statusValue === "waiting_finance"
      ? "blue"
      : statusValue === "done"
        ? "success"
        : statusValue === "pending"
        ? "warning" 
        : "muted";

  return <Badge variant={variant} className={className}>{label}</Badge>;
}
