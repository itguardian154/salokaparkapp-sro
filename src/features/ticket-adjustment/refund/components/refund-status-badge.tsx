import { Badge } from "@/components/ui/badge";
import { getRefundStatusLabel, normalizeRefundStatus } from "../utils/refund-status";

export function RefundStatusBadge({
  status,
  label,
}: {
  status?: string | null;
  label?: string | null;
}) {
  if (!status) return label || "-";

  const normalizedStatus = normalizeRefundStatus(status);

  const isSuccess = [
    "approved",
    "completed",
    "done",
    "paid",
    "transferred",
  ].includes(normalizedStatus);

  const isPending =
    normalizedStatus.startsWith("waiting") ||
    normalizedStatus.startsWith("menunggu") ||
    normalizedStatus === "pending" ||
    normalizedStatus.startsWith("pending_");

  const isRejected = [
    "rejected",
    "cancelled",
    "canceled",
  ].includes(normalizedStatus);

  const variant = isSuccess
    ? "success"
    : isPending
      ? "warning"
      : isRejected
        ? "rose"
        : normalizedStatus === "draft"
          ? "blue"
          : "muted";

  return (
    <Badge
      variant={variant}
      className="h-auto max-w-full whitespace-normal text-left font-semibold"
    >
      {getRefundStatusLabel(status, label)}
    </Badge>
  );
}
