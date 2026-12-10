import type { ActivityItemData } from "@/components/activity/activity-item";
import type { RefundDetail } from "../types/refund";

export function getRefundActivityItems(refund: RefundDetail): ActivityItemData[] {
  if (refund.activities?.length) {
    return refund.activities.map((activity) => ({
      id: activity.id,
      primaryText: activity.user?.name || activity.action_label || "Aktivitas Refund",
      secondaryText: activity.description,
      occurredAt: activity.created_at,
      occurredAtLabel: activity.created_at_human ?? undefined,
      changes: activity.changes,
      action: activity.event,
    }));
  }

  const milestones = [
    {
      id: "created",
      primaryText: "Refund diajukan",
      secondaryText: "",
      occurredAt: refund.created_at,
    },
    {
      id: "approved",
      primaryText: "Refund disetujui",
      secondaryText: refund.approved_by_employee_id ? `ID karyawan ${refund.approved_by_employee_id}` : "",
      occurredAt: refund.approved_at,
    },
    {
      id: "proof",
      primaryText: "Bukti bayar diunggah",
      secondaryText: refund.uploaded_by_user?.name ?? "",
      occurredAt: refund.proof?.uploaded_at,
    },
  ];
  const dated = milestones
    .map((milestone) => ({ ...milestone, time: Date.parse(milestone.occurredAt ?? "") }))
    .filter(({ time }) => Number.isFinite(time));

  const lastUpdate = Date.parse(refund.updated_at ?? "");
  if (Number.isFinite(lastUpdate) && dated.every(({ time }) => time < lastUpdate)) {
    dated.push({
      id: "last-update",
      primaryText: "Data refund terakhir diperbarui",
      secondaryText: "",
      occurredAt: refund.updated_at,
      time: lastUpdate,
    });
  }

  return dated
    .sort((first, second) => second.time - first.time)
    .map(({ id, primaryText, secondaryText, occurredAt }) => ({
      id,
      primaryText,
      secondaryText,
      occurredAt,
      changes: null,
    }));
}
