const refundStatusLabels: Record<string, string> = {
  draft: "Draft",
  pending: "Menunggu Persetujuan",
  approved: "Disetujui",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  completed: "Selesai",
  done: "Selesai",
  paid: "Lunas",
  waiting_sales_update: "Menunggu Update Sales",
  waiting_finance_supervisor_approval:
    "Menunggu Persetujuan SPV/Manager Finance",
};

export const normalizeRefundStatus = (status: string) =>
  status.trim().toLowerCase().replace(/[\s-]+/g, "_");

export function getRefundStatusLabel(status?: string | null, label?: string | null) {
  if (!status) return label || "-";

  return label || refundStatusLabels[normalizeRefundStatus(status)] || status.replaceAll("_", " ");
}
