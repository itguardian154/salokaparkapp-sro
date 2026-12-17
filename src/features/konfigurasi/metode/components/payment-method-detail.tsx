import { useEffect, useState } from "react";
import { FaEye, FaUserEdit } from "react-icons/fa";
import ActivityLog from "@/components/activity/activity-log";
import AppModal from "@/components/base-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPaymentMethod, getPaymentMethodErrorMessage } from "../service/payment-method";
import type { PaymentMethodDetail } from "../types/payment-method";
import PaymentMethodForm from "./payment-method-form";

type PaymentMethodDetailProps = {
  id: number;
  mode: "detail" | "edit";
  onClose: () => void;
  onSaved: () => void;
};

export default function PaymentMethodDetailModal({ id, mode, onClose, onSaved }: PaymentMethodDetailProps) {
  const [detail, setDetail] = useState<PaymentMethodDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void getPaymentMethod(id, controller.signal)
      .then((method) => {
        if (!controller.signal.aborted) setDetail(method);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setError(getPaymentMethodErrorMessage(error, "Gagal memuat detail metode pembayaran."));
        }
      });
    return () => controller.abort();
  }, [id, retry]);

  if (mode === "edit" && detail) {
    return <PaymentMethodForm method={detail} onClose={onClose} onSaved={onSaved} />;
  }

  return (
    <AppModal
      open
      onClose={onClose}
      title={mode === "edit" ? "Edit Metode Pembayaran" : "Detail Metode Pembayaran"}
      icon={mode === "edit" ? <FaUserEdit /> : <FaEye />}
      footer={<div className="flex justify-end"><Button variant="outline" onClick={onClose}>Tutup</Button></div>}
    >
      {error ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-red-600">{error}</p>
          <Button variant="primer" onClick={() => {
            setError(null);
            setRetry((count) => count + 1);
          }}>
            Coba lagi
          </Button>
        </div>
      ) : detail ? (
        <div className="space-y-5">
          <AppModal.Section title="Metode Pembayaran" showHeader={false}>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Nama</dt><dd className="font-medium">{detail.name}</dd></div>
              <div><dt className="text-slate-500">Tipe</dt><dd className="font-medium">{detail.type}</dd></div>
              <div><dt className="text-slate-500">Nomor Rekening</dt><dd className="font-medium">{detail.account_number ?? "-"}</dd></div>
              <div>
                <dt className="mb-1 text-slate-500">Status</dt>
                <dd><Badge variant={detail.is_active ? "success" : "muted"}>{detail.is_active ? "Aktif" : "Nonaktif"}</Badge></dd>
              </div>
            </dl>
          </AppModal.Section>
          <AppModal.Section title="Riwayat Aktivitas">
            <ActivityLog data={detail.activities?.map((activity) => ({
              id: activity.id,
              primaryText: activity.description,
              secondaryText: activity.user?.name ?? "Sistem",
              occurredAt: activity.created_at,
              occurredAtLabel: activity.created_at_human ?? undefined,
              changes: activity.changes,
              action: activity.action_label ?? activity.event,
            }))} />
          </AppModal.Section>
        </div>
      ) : (
        <p role="status" className="p-4 text-center text-sm text-slate-500">Memuat detail metode pembayaran...</p>
      )}
    </AppModal>
  );
}
