import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import RingkasanTiketTerpilih from "@/features/reservasi/components/ringkasan-tiket-terpilih";
import type { Ticket } from "@/features/reservasi/service/tiket-service";
import { formatRupiah } from "@/lib/utils";
import { Loader2, Wallet } from "lucide-react";
import { useErrorToast } from "../../hooks/use-error-toast";
import { useTicketDeposit } from "../hooks/use-ticket-deposit";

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
          <Button type="button" variant="outline" onClick={close} disabled={busy}>Kembali</Button>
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
        {preview && (
          <>
            <dl className="grid grid-cols-2 gap-3 rounded-lg border p-3 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Tiket valid</dt>
                <dd className="text-sm font-semibold">{preview.valid_count.toLocaleString("id-ID")}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Tiket tidak valid</dt>
                <dd className="text-sm font-semibold">{preview.invalid_count.toLocaleString("id-ID")}</dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-xs text-muted-foreground">Total Deposit</dt>
                <dd className="break-words text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  {formatRupiah(preview.total_amount)}
                </dd>
              </div>
            </dl>
            {preview.tickets.length > 0 && (
              <details className="rounded-lg border p-3 text-sm">
                <summary className="cursor-pointer font-medium">Tiket dari Preview</summary>
                <ul className="mt-2 max-h-48 divide-y overflow-y-auto">
                  {preview.tickets.map((ticket, index) => (
                    <li key={`${index}-${ticket}`} className="break-all py-2">{ticket}</li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </div>
    </AppModal>
  );
}
