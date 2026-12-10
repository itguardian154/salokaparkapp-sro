import ActivitySheet from "@/components/activity/activity-sheet";
import DetailActionFooter from "@/components/detail-page/detail-action-footer";
import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import API_URLS from "@/config/env";
import { formatRupiah } from "@/lib/utils";
import { Landmark, Pencil, ReceiptText, Send, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { MdWorkHistory } from "react-icons/md";
import { RiRefund2Line } from "react-icons/ri";
import { useLocation } from "react-router-dom";
import TicketAdjustmentDetailLayout, {
  TicketAdjustmentDetailFields,
} from "../../components/ticket-adjustment-detail-layout";
import { useTicketAdjustmentDetail } from "../../hooks/use-ticket-adjustment-detail";
import { getRefundDetail } from "../service/refund-service";
import { getRefundActivityItems } from "../utils/refund-activity";
import RefundUpdateModal from "./refund-update-modal";
import UploadBuktiBayarModal from "./upload-bukti-bayar";

type RefundModal = {
  refundId: number;
  kind: "request" | "edit" | "upload";
};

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

function resolveProofUrl(url?: string) {
  if (!url?.trim()) return undefined;

  try {
    const attachment = new URL(url, new URL("..", API_URLS.sro));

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

export default function RefundDetailPage() {
  const { state } = useLocation();
  const [modal, setModal] = useState<RefundModal>();
  const [openActivity, setOpenActivity] = useState(false);

  const { detail, error, canRetry, retry } = useTicketAdjustmentDetail(
    getRefundDetail,
    "Refund tidak ditemukan.",
    "Gagal memuat detail refund.",
  );

  const activityLogs = useMemo(
    () => (detail ? getRefundActivityItems(detail) : []),
    [detail],
  );

  const linkedNumber =
    typeof state?.refundNumber === "string"
      ? state.refundNumber
      : undefined;

  const refundNumber =
    detail?.refund_number ||
    linkedNumber ||
    (detail && `#${detail.id}`);

  const refundNumberValue = refundNumber && (
    <span className="font-semibold">{refundNumber}</span>
  );

  const refundAmountValue = detail && (
    <span className="text-emerald-700 dark:text-emerald-300">
      {formatRupiah(detail.refund_amount)}
    </span>
  );

  const statusBadge = detail?.status && (
    <Badge
      variant="muted"
      className="max-w-full whitespace-normal capitalize"
    >
      {detail.status.replaceAll("_", " ")}
    </Badge>
  );

  const proofName = detail?.proof?.name;
  const proofUrl = resolveProofUrl(detail?.proof?.url);
  const proofMimeType = detail?.proof?.mime_type;

  const waitingForSalesUpdate = detail
    ? isWaitingForSalesUpdate(detail.status)
    : false;

  const activeModal =
    modal?.refundId === detail?.id ? modal?.kind : undefined;

  function closeModal() {
    setModal(undefined);
  }

  function refreshDetail() {
    closeModal();
    retry();
  }

  const proofFile = !proofUrl ? (
    <p className="text-sm text-muted-foreground">
      Bukti bayar tidak tersedia.
    </p>
  ) : proofMimeType && !proofMimeType.startsWith("image/") ? (
    <a
      href={proofUrl}
      target="_blank"
      rel="noreferrer"
      className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
    >
      Buka bukti bayar
    </a>
  ) : (
    <img
      src={proofUrl}
      alt={proofName || "Bukti pembayaran refund"}
      className="max-h-[450px] w-auto max-w-full rounded-lg border object-contain"
      loading="lazy"
    />
  );

  return (
    <TicketAdjustmentDetailLayout
      icon={RiRefund2Line}
      title="Detail Refund"
      subtitle={refundNumberValue}
      listPath="/ticket-adjustment/refund"
      loadingText={!detail ? "Memuat detail refund..." : undefined}
      error={error}
      onRetry={canRetry ? retry : undefined}
      footer={
        detail && (
          <DetailActionFooter
            actions={[
              {
                id: "update-refund",
                label: waitingForSalesUpdate
                  ? "Edit Refund"
                  : "Minta Update Sales",
                icon: waitingForSalesUpdate ? (
                  <Pencil size={15} aria-hidden="true" />
                ) : (
                  <Send size={15} aria-hidden="true" />
                ),
                variant: "primer",
                mobileColor: "bg-primer-60",
                onClick: () =>
                  setModal({
                    refundId: detail.id,
                    kind: waitingForSalesUpdate ? "edit" : "request",
                  }),
              },
            ]}
          />
        )
      }
    >
      {detail && (
        <>
          <DetailSection
            icon={ReceiptText}
            title="Informasi Refund"
            action={
              <Button
                type="button"
                onClick={() => setOpenActivity(true)}
                variant="amberBorder"
                size="lg"
                className="bg-white/90 shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <MdWorkHistory size={16} aria-hidden="true" />
                Log Aktivitas
              </Button>
            }
          >
            <TicketAdjustmentDetailFields
              fields={[
                ["Nomor Refund", refundNumberValue],
                ["Nominal Refund", refundAmountValue],
                [
                  "Sales Order",
                  detail.sales_order?.sales_order_number ||
                    detail.sales_order_id,
                ],
                ["Pelanggan", detail.sales_order?.customer_name],
                ["Status", statusBadge],
              ]}
            />
          </DetailSection>

          <DetailSection
            icon={Landmark}
            title="Rekening Penerima"
            variant="orange"
          >
            <TicketAdjustmentDetailFields
              fields={[
                ["Bank", detail.bank_name],
                ["Cabang", detail.bank_branch],
                ["Atas Nama", detail.account_name],
                ["Nomor Rekening", detail.account_number],
                ["Nomor Telepon", detail.account_phone],
              ]}
            />
          </DetailSection>

          <DetailSection
            icon={ReceiptText}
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
                <Upload aria-hidden="true" />
                Upload Bukti Bayar
              </Button>
            }
          >
            {detail.proof ? (
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-center rounded-xl border bg-muted/30 p-4">
                  {proofFile}
                </div>

                {proofName && (
                  <p className="break-all text-center text-xs text-muted-foreground">
                    {proofName}
                  </p>
                )}
              </div>
            ) : (
              <p className="p-5 text-sm text-muted-foreground">
                Belum ada bukti bayar.
              </p>
            )}
          </DetailSection>

          <ActivitySheet
            open={openActivity}
            onOpenChange={setOpenActivity}
            data={activityLogs}
          />

          {activeModal === "upload" && (
            <UploadBuktiBayarModal
              refundId={detail.id}
              onClose={closeModal}
              onUploaded={refreshDetail}
            />
          )}

          {(activeModal === "request" ||
            (activeModal === "edit" && waitingForSalesUpdate)) && (
            <RefundUpdateModal
              refund={detail}
              mode={activeModal}
              onClose={closeModal}
              onSaved={refreshDetail}
            />
          )}
        </>
      )}
    </TicketAdjustmentDetailLayout>
  );
}