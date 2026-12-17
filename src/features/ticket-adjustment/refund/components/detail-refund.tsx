import ActivitySheet from "@/components/activity/activity-sheet";
import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";
import SROHistoryApproval from "@/components/detail-page/history-approval";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import API_URLS from "@/config/env";
import {
  formatDateTime,
  formatTanggal,
  formatRupiah,
} from "@/lib/utils";
import {
  Landmark,
  Pencil,
  ReceiptText,
  Send,
  Upload,
  ClipboardList,
  Image,
  Building2,
  ExternalLink,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { MdWorkHistory } from "react-icons/md";
import { RiRefund2Line } from "react-icons/ri";
import { useLocation, useNavigate } from "react-router-dom";
import TicketAdjustmentApprovalFooter from "../../components/ticket-adjustment-approval-footer";
import { useTicketAdjustmentDetail } from "../../hooks/use-ticket-adjustment-detail";
import { getRefundDetail } from "../service/refund-service";
import type { RefundDetail } from "../types/refund";
import { getRefundActivityItems } from "../utils/refund-activity";
import RefundUpdateModal from "./refund-update-modal";
import UploadBuktiBayarModal from "./upload-bukti-bayar";

type RefundModal = {
  refundId: number;
  kind: "request" | "edit" | "upload";
};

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

// ==============================
// STATUS BADGE
// ==============================

function RefundStatusBadge({
  status,
  label,
}: {
  status?: string | null;
  label?: string | null;
}) {
  if (!status) return label || "-";

  const normalizedStatus = status.toLowerCase();

  const isSuccess = [
    "approved",
    "completed",
    "done",
    "paid",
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
        refundStatusLabels[normalizedStatus] ||
        status.replaceAll("_", " ")}
    </Badge>
  );
}

// ==============================
// DETAIL FIELDS
// ==============================

function RefundDetailFields({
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

function RefundEmptyState({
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
// HELPERS
// ==============================

function isWaitingForSalesUpdate(status: string) {
  const words = status.toLowerCase().split(/[^a-z]+/);

  return (
    words.includes("sales") &&
    words.includes("update") &&
    words.some(
      (word) =>
        word === "waiting" ||
        word === "pending" ||
        word === "menunggu",
    )
  );
}

function resolveProofUrl(url?: string | null) {
  if (!url?.trim()) return undefined;

  try {
    const attachment = new URL(
      url,
      new URL("..", API_URLS.sro),
    );

    if (
      attachment.protocol === "http:" ||
      attachment.protocol === "https:"
    ) {
      return attachment.href;
    }
  } catch {
    return undefined;
  }
}

function formatFileSize(size?: number | null) {
  if (
    size == null ||
    !Number.isFinite(size) ||
    size < 0
  ) {
    return "-";
  }

  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(2)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

// ==============================
// MAIN COMPONENT
// ==============================

export default function RefundDetailPage() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const [modal, setModal] = useState<RefundModal>();
  const [openActivity, setOpenActivity] = useState(false);

  const { detail, error, canRetry, retry, replaceDetail } =
    useTicketAdjustmentDetail(
      getRefundDetail,
      "Refund tidak ditemukan.",
      "Gagal memuat detail refund.",
    );

  // ==============================
  // ACTIVITY LOGS
  // ==============================

  const activityLogs = useMemo(
    () => (detail ? getRefundActivityItems(detail) : []),
    [detail],
  );

  // ==============================
  // REFUND INFORMATION
  // ==============================

  const linkedNumber =
    typeof state?.refundNumber === "string"
      ? state.refundNumber
      : undefined;

  const refundNumber =
    detail?.refund_number ||
    linkedNumber ||
    (detail && `#${detail.id}`);

  const refundNumberValue = refundNumber && (
    <span className="font-semibold">
      {refundNumber}
    </span>
  );

  const refundAmountValue = detail && (
    <span className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
      {formatRupiah(detail.refund_amount)}
    </span>
  );

  const salesOrder = detail?.sales_order;
  const eventOrder = detail?.event_order;
  const proof = detail?.proof;
  const uploadedByUser = detail?.uploaded_by_user;

  // ==============================
  // APPROVAL HISTORY
  // ==============================

  const approvedEmployeeId =
    detail?.approved_by_employee_id;

  const approver =
    approvedEmployeeId &&
      uploadedByUser?.employee_id === approvedEmployeeId
      ? uploadedByUser
      : null;

  const approvals =
    detail?.approved_at || approvedEmployeeId
      ? [
        {
          action: "Disetujui oleh,",
          name:
            approver?.name ??
            approvedEmployeeId ??
            "-",
          grade: approver?.position ?? "-",
        },
      ]
      : [];

  // ==============================
  // PROOF INFORMATION
  // ==============================

  const proofName = proof?.name;
  const proofUrl = resolveProofUrl(proof?.url);
  const proofMimeType = proof?.mime_type;

  // ==============================
  // MODAL HANDLERS
  // ==============================

  const waitingForSalesUpdate = detail
    ? isWaitingForSalesUpdate(detail.status)
    : false;

  const activeModal =
    modal?.refundId === detail?.id
      ? modal?.kind
      : undefined;

  function closeModal() {
    setModal(undefined);
  }

  function refreshDetail() {
    closeModal();
    retry();
  }

  function handleRefundSaved(savedDetail?: RefundDetail) {
    if (detail && savedDetail?.id === detail.id && savedDetail.status && savedDetail.status !== detail.status) {
      closeModal();
      replaceDetail({ ...detail, ...savedDetail });
      return;
    }
    refreshDetail();
  }

  // ==============================
  // PROOF PREVIEW
  // ==============================

  const proofFile = !proofUrl ? (
    <p className="text-sm text-muted-foreground">
      Bukti bayar tidak tersedia.
    </p>
  ) : !proofMimeType ||
    proofMimeType.startsWith("image/") ? (
    <a
      href={proofUrl}
      target="_blank"
      rel="noreferrer"
      className="flex max-w-full justify-center"
    >
      <img
        src={proofUrl}
        alt={proofName || "Bukti pembayaran refund"}
        className="max-h-[450px] w-auto max-w-full rounded-lg border object-contain"
        loading="lazy"
      />
    </a>
  ) : (
    <a
      href={proofUrl}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
    >
      <ExternalLink size={16} />
      Buka bukti bayar
    </a>
  );

  return (
    <DetailPageLayout
      icon={RiRefund2Line}
      title="Detail Refund"
      subtitle={refundNumberValue}
      onClose={() =>
        navigate("/ticket-adjustment/refund")
      }
      footer={
        detail && (
          <TicketAdjustmentApprovalFooter
            key={`${detail.id}:${detail.status}`}
            document="Refund"
            id={detail.id}
            referenceNumber={refundNumber ?? `#${detail.id}`}
            checkApproval={!waitingForSalesUpdate}
            onRefresh={refreshDetail}
            actions={[
              {
                id: "update-refund",
                label: waitingForSalesUpdate
                  ? "Edit Refund"
                  : "Minta Update Sales",
                icon: waitingForSalesUpdate ? (
                  <Pencil
                    size={15}
                    aria-hidden="true"
                  />
                ) : (
                  <Send
                    size={15}
                    aria-hidden="true"
                  />
                ),
                variant: "primer",
                mobileColor: "bg-primer-60",
                onClick: () =>
                  setModal({
                    refundId: detail.id,
                    kind: waitingForSalesUpdate
                      ? "edit"
                      : "request",
                  }),
              },
            ]}
          />
        )
      }
    >
      {/* ERROR START */}

      {error && (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30">
          <p
            role="alert"
            className="text-sm font-medium text-red-600 dark:text-red-400"
          >
            {error}
          </p>

          {canRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retry}
            >
              Coba Lagi
            </Button>
          )}
        </div>
      )}

      {/* ERROR END */}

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
            Memuat detail refund...
          </p>
        </div>
      )}

      {/* LOADING END */}

      {detail && (
        <>
          {/* INFORMASI REFUND START */}

          <DetailSection
            icon={ReceiptText}
            title="Informasi Refund"
            variant="blue"
            action={
              <Button
                type="button"
                onClick={() => setOpenActivity(true)}
                variant="amberBorder"
                size="lg"
                className="bg-white/90 shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <MdWorkHistory
                  size={16}
                  aria-hidden="true"
                />
                Log Aktivitas
              </Button>
            }
          >
            <RefundDetailFields
              fields={[
                [
                  "Nomor Refund",
                  refundNumberValue,
                ],
                [
                  "Nominal Refund",
                  refundAmountValue,
                ],
                [
                  "Sales Order",
                  salesOrder?.sales_order_number ||
                  detail.sales_order_id,
                ],
                [
                  "Pelanggan",
                  salesOrder?.customer_name,
                ],
                [
                  "Status Refund",
                  <RefundStatusBadge
                    status={detail.status}
                  />,
                ],
              ]}
            />
          </DetailSection>

          {/* INFORMASI REFUND END */}

          {/* INFORMASI SALES ORDER START */}

          <DetailSection
            icon={ClipboardList}
            title="Informasi Sales Order"
            variant="blue"
          >
            {salesOrder ? (
              <RefundDetailFields
                fields={[
                  [
                    "Nomor Sales Order",
                    salesOrder.sales_order_number,
                  ],
                  [
                    "Nomor Invoice",
                    salesOrder.invoice_number,
                  ],
                  [
                    "Pelanggan",
                    salesOrder.customer_name,
                  ],
                  [
                    "Alamat Pelanggan",
                    salesOrder.customer_address,
                  ],
                  [
                    "Sales Person",
                    salesOrder.sales_person_name,
                  ],
                  [
                    "Partner",
                    salesOrder.partner_name,
                  ],
                  [
                    "Cabang Partner",
                    salesOrder.partner_branch_name,
                  ],
                  [
                    "Booking Type",
                    <span className="capitalize">
                      {salesOrder.booking_type || "-"}
                    </span>,
                  ],
                  [
                    "Segment",
                    salesOrder.segment_name,
                  ],
                  [
                    "Tanggal Sales Order",
                    formatTanggal(
                      salesOrder.sales_order_date,
                    ),
                  ],
                  [
                    "Tanggal Kedatangan",
                    formatTanggal(
                      salesOrder.arrival_date,
                    ),
                  ],
                  [
                    "Total Sales Order",
                    formatRupiah(
                      salesOrder.total_amount,
                    ),
                  ],
                  [
                    "Total Pembayaran",
                    formatRupiah(
                      salesOrder.paid_amount,
                    ),
                  ],
                  [
                    "Status Pembayaran",
                    <RefundStatusBadge
                      status={salesOrder.payment_status}
                    />,
                  ],
                  [
                    "Status Sales Order",
                    <RefundStatusBadge
                      status={salesOrder.status}
                      label={salesOrder.status_label}
                    />,
                  ],
                ]}
              />
            ) : (
              <div className="p-5">
                <RefundEmptyState
                  message="Informasi sales order tidak tersedia."
                />
              </div>
            )}
          </DetailSection>

          {/* INFORMASI SALES ORDER END */}

          {/* REKENING PENERIMA START */}

          <DetailSection
            icon={Landmark}
            title="Rekening Penerima"
            variant="orange"
          >
            <RefundDetailFields
              fields={[
                [
                  "Nama Bank",
                  detail.bank_name,
                ],
                [
                  "Cabang Bank",
                  detail.bank_branch,
                ],
                [
                  "Atas Nama",
                  detail.account_name,
                ],
                [
                  "Nomor Rekening",
                  detail.account_number,
                ],
                [
                  "Nomor Telepon",
                  detail.account_phone,
                ],
              ]}
            />
          </DetailSection>

          {/* REKENING PENERIMA END */}


          {/* BUKTI BAYAR START */}

          <DetailSection
            icon={Image}
            title="Bukti Bayar"
            variant="green"
            action={
              <Button
                type="button"
                variant="success"
                size="sm"
                onClick={() =>
                  setModal({
                    refundId: detail.id,
                    kind: "upload",
                  })
                }
              >
                <Upload
                  size={16}
                  aria-hidden="true"
                />
                Upload Bukti Bayar
              </Button>
            }
          >
            {proof ? (
              <>

                <div className="space-y-3 border-t border-slate-200 p-5 dark:border-slate-700">
                  <div className="flex items-center justify-center rounded-xl border bg-muted/30 p-4">
                    {proofFile}
                  </div>

                  {proofUrl && (
                    <div className="flex justify-center">
                      <a
                        href={proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        <ExternalLink size={14} />
                        Lihat Bukti Bayar
                      </a>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="p-5">
                <RefundEmptyState
                  message="Belum ada bukti bayar."
                />
              </div>
            )}
          </DetailSection>

          {/* BUKTI BAYAR END */}


          <SROHistoryApproval approvals={approvals} />

          {/* RIWAYAT PERSETUJUAN END */}

          {/* ACTIVITY SHEET START */}

          <ActivitySheet
            open={openActivity}
            onOpenChange={setOpenActivity}
            data={activityLogs}
          />

          {/* ACTIVITY SHEET END */}

          {/* UPLOAD BUKTI BAYAR MODAL START */}

          {activeModal === "upload" && (
            <UploadBuktiBayarModal
              refundId={detail.id}
              onClose={closeModal}
              onUploaded={refreshDetail}
            />
          )}

          {/* UPLOAD BUKTI BAYAR MODAL END */}

          {/* UPDATE REFUND MODAL START */}

          {(activeModal === "request" ||
            (activeModal === "edit" &&
              waitingForSalesUpdate)) && (
              <RefundUpdateModal
                refund={detail}
                mode={activeModal}
                onClose={closeModal}
                onSaved={handleRefundSaved}
              />
            )}

          {/* UPDATE REFUND MODAL END */}
        </>
      )}
    </DetailPageLayout>
  );
}
