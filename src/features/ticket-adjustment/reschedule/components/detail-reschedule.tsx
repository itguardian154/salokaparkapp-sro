import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";
import SROHistoryApproval from "@/components/detail-page/history-approval";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatTanggal } from "@/lib/utils";
import { CalendarClock, CalendarDays, Ticket } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import TicketAdjustmentApprovalFooter from "../../components/ticket-adjustment-approval-footer";
import { useErrorToast } from "../../hooks/use-error-toast";
import { useTicketAdjustmentDetail } from "../../hooks/use-ticket-adjustment-detail";
import { getRescheduleDetail } from "../service/reschedule-service";

const statusLabels: Record<string, string> = {
  active: "Aktif",
  inactive: "Tidak Aktif",
  draft: "Draft",
  approved: "Disetujui",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  completed: "Selesai",
  waiting_for_reschedule:
    "Menunggu Persetujuan SPV/FA atau Manager Finance",
};

const approvalActionLabels: Record<string, string> = {
  submit: "Dibuat oleh,",
  approve: "Disetujui oleh,",
  reject: "Ditolak oleh,",
  accept: "Diterima oleh,",
  back_to_draft: "Dikembalikan ke Draft oleh,",
  cancel: "Dibatalkan oleh,",
  reschedule: "Dijadwalkan ulang oleh,",
};

// ==============================
// STATUS BADGE
// ==============================

function RescheduleStatusBadge({
  status,
  label,
}: {
  status?: string | null;
  label?: string | null;
}) {
  if (!status) return label || "-";

  const normalizedStatus = status.toLowerCase();

  const isSuccess = [
    "active",
    "approved",
    "completed",
  ].includes(normalizedStatus);

  const isPending =
    normalizedStatus.startsWith("waiting") ||
    normalizedStatus === "pending";

  const isRejected = [
    "rejected",
    "cancelled",
  ].includes(normalizedStatus);

  const colorClass = isSuccess
    ? "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400"
    : isPending
      ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400"
      : isRejected
        ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400"
        : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

  return (
    <Badge
      variant="muted"
      className={`h-auto max-w-full whitespace-normal text-left ${colorClass}`}
    >
      {label ||
        statusLabels[normalizedStatus] ||
        status.replaceAll("_", " ")}
    </Badge>
  );
}

// ==============================
// DETAIL FIELDS
// ==============================

function RescheduleDetailFields({
  fields,
}: {
  fields: readonly (readonly [string, ReactNode])[];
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

// ==============================
// EMPTY STATE
// ==============================

function RescheduleEmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex min-h-24 items-center justify-center rounded-xl border border-dashed p-5">
      <p className="text-center text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  );
}

// ==============================
// MAIN COMPONENT
// ==============================

export default function RescheduleDetailPage() {
  const navigate = useNavigate();

  const { detail, error, retry } =
    useTicketAdjustmentDetail(
      getRescheduleDetail,
      "Pengajuan reschedule tidak ditemukan.",
      "Gagal memuat detail reschedule.",
    );

  useErrorToast(error);

  const tickets = detail?.tickets ?? [];
  const approvals = detail?.approvals ?? [];

  return (
    <DetailPageLayout
      icon={CalendarClock}
      title="Detail Reschedule"
      subtitle={detail?.reschedule_number}
      onClose={() =>
        navigate("/ticket-adjustment/reschedule")
      }
      footer={
        detail?.status === "waiting_for_reschedule" && (
          <TicketAdjustmentApprovalFooter
            key={detail.id}
            document="TicketRescheduleRequest"
            id={detail.id}
            referenceNumber={detail.reschedule_number}
            onRefresh={retry}
          />
        )
      }
    >
      {/* LOADING START */}

      {!detail && !error && (
        <div
          role="status"
          className="flex min-h-[250px] flex-col items-center justify-center gap-3"
        >
          <div
            aria-hidden="true"
            className="size-8 animate-spin rounded-full border-4 border-primer-60 border-t-transparent"
          />

          <p className="text-sm text-muted-foreground">
            Memuat detail reschedule...
          </p>
        </div>
      )}

      {/* LOADING END */}

      {/* ERROR START */}

      {!detail && error && (
        <div className="flex min-h-[250px] items-center justify-center p-5">
          <p className="text-sm text-muted-foreground">
            Gagal memuat detail reschedule.
          </p>
        </div>
      )}

      {/* ERROR END */}

      {detail && (
        <>
          {/* INFORMASI RESCHEDULE START */}

          <DetailSection
            icon={CalendarDays}
            title="Informasi Reschedule"
            variant="blue"
          >
            <RescheduleDetailFields
              fields={[
                [
                  "Nomor Reschedule",
                  detail.reschedule_number,
                ],
                [
                  "Sales Order",
                  detail.sales_order?.sales_order_number,
                ],
                [
                  "Pelanggan",
                  detail.sales_order?.customer_name,
                ],
                [
                  "Jadwal Reschedule",
                  formatTanggal(detail.requested_date),
                ],
                [
                  "Jumlah Tiket",
                  `${tickets.length} Tiket`,
                ],

                [
                  "Status",
                  <RescheduleStatusBadge
                    status={detail.status}
                    label={detail.status_label}
                  />,
                ],
              ]}
            />

            {/* ALASAN RESCHEDULE START */}

            <div className="border-t border-slate-200 px-5 py-4 dark:border-slate-700">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Alasan Reschedule
                </p>

                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {detail.reason || "-"}
                </p>
              </div>
            </div>

            {/* ALASAN RESCHEDULE END */}
          </DetailSection>

          {/* INFORMASI RESCHEDULE END */}

          {/* TIKET RESCHEDULE START */}

          <DetailSection
            icon={Ticket}
            title={`Tiket Reschedule`}
            variant="orange"
          >
            <div className="p-5">
              {tickets.length === 0 ? (
                <RescheduleEmptyState
                  message="Belum ada tiket pada pengajuan ini."
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full min-w-[48rem] text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <tr>
                        <th
                          scope="col"
                          className="w-12 px-4 py-3 text-center"
                        >
                          No.
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Nama Produk
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Barcode
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Jadwal Sebelumnya
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Jadwal Diajukan
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      {tickets.map((entry, index) => (
                        <tr
                          key={entry.id}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <td className="px-4 py-3 text-center tabular-nums text-muted-foreground">
                            {index + 1}
                          </td>

                          <td className="px-4 py-3 font-medium">
                            {entry.product_name || "-"}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                            {entry.barcode || "-"}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                            {formatTanggal(
                              entry.previous_date,
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-primer-60">
                            {formatTanggal(
                              entry.requested_date,
                            )}
                          </td>

                          <td className="px-4 py-3">
                            <RescheduleStatusBadge
                              status={entry.status}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>

                    <tfoot className="border-t border-slate-200 bg-muted/30 dark:border-slate-700">
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-3 text-sm font-semibold"
                        >
                          Total: {tickets.length} Tiket
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </DetailSection>

          {/* TIKET RESCHEDULE END */}

          {/* RIWAYAT PERSETUJUAN START */}

          <SROHistoryApproval
            approvals={approvals.map((approval) => ({
              action:
                approvalActionLabels[
                  approval.action.replaceAll("-", "_")
                ] ?? approval.action,
              name: approval.employee_name ?? "-",
              grade:
                approval.grade ??
                approval.position ??
                approval.department ??
                "-",
            }))}
          />

          {/* RIWAYAT PERSETUJUAN END */}
        </>
      )}
    </DetailPageLayout>
  );
}
