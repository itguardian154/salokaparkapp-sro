import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import RingkasanTiketTerpilih from "@/features/reservasi/tiket/components/ringkasan-tiket-terpilih";
import type { Ticket } from "@/features/reservasi/tiket/types/tiket";
import { Loader2, Wallet } from "lucide-react";
import { useErrorToast } from "../../hooks/use-error-toast";
import { useTicketDeposit } from "../hooks/use-ticket-deposit";
import DepositTicketPreview from "./deposit-ticket-preview";

type DepositTiketModalProps = {
  salesOrderId: number;
  tickets: Ticket[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
};

export default function DepositTiketModal({ salesOrderId, tickets, onClose, onSuccess }: DepositTiketModalProps) {
  const { preview, loading, error, submitting, submitted, canSubmit, submitDeposit } =
    useTicketDeposit(salesOrderId, tickets);
  const ineligible = preview && (!preview.eligible || preview.valid_count === 0);
  useErrorToast(error ?? (ineligible
    ? "Pilihan tiket ini belum bisa diajukan untuk deposit. Kembali untuk mengubah pilihan."
    : undefined));
  const busy = submitting || submitted;

  function close() {
    if (!busy) onClose();
  }

  async function confirmDeposit() {
    if (await submitDeposit()) {
      toast.add({ title: "Pengajuan deposit berhasil dibuat.", type: "success" });
      await onSuccess();
    }
  }

  return (
    <AppModal
      open
      onClose={close}
      title="Preview Deposit Tiket"
      icon={<Wallet size={18} aria-hidden="true" />}
      className="max-w-lg"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="destructive" onClick={close} disabled={busy}>Batal</Button>
          <Button type="button" variant="slate" onClick={() => void confirmDeposit()} disabled={!canSubmit}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {busy ? "Memproses..." : "Ajukan Deposit"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <RingkasanTiketTerpilih tickets={tickets} />
        {loading && (
          <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Memeriksa tiket yang dipilih...
          </div>
        )}
        {submitted && <p role="status" className="text-sm text-muted-foreground">Memperbarui daftar tiket...</p>}
        {preview && <DepositTicketPreview preview={preview} />}
      </div>
    </AppModal>
  );
}
