import { Ticket, Loader2, AlertCircle } from "lucide-react";
import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useBuatTiket, type UseBuatTiketOptions } from "../hooks/use-buat-tiket";

interface CreateTicketModalProps extends UseBuatTiketOptions {
  createdTicketCount: number;
  totalTicketCount: number;
}

const CreateTicketModal = ({
  createdTicketCount,
  totalTicketCount,
  ...options
}: CreateTicketModalProps) => {
  const { remainingTickets } = options;
  const {
    canCreateTicket,
    quantity,
    setQuantity,
    parsedQuantity,
    showConfirmation,
    setShowConfirmation,
    loading,
    handleClose,
    handleSubmit,
    handleConfirmCreate,
  } = useBuatTiket(options);

  return (
    <>
      <AppModal
        open={!showConfirmation}
        onClose={handleClose}
        title="Buat Tiket"
        icon={<Ticket size={18} />}
        className="max-w-lg max-h-[70vh]"
        footer={
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="destructive"
              onClick={handleClose}
              disabled={loading}
            >
              Batal
            </Button>

            <Button
              type="button"
              variant="primer"
              onClick={handleSubmit}
              disabled={!canCreateTicket || loading || !quantity}
            >
              <Ticket size={14} />
              Buat Tiket
            </Button>
          </div>
        }
      >
        <div className="max-h-[70vh] space-y-6 overflow-y-auto pr-1">
          {/* JUMLAH TIKET */}
          <AppModal.Section title="Jumlah Tiket">
            <Field>
              <FieldLabel>
                Jumlah tiket yang akan dibuat{" "}
                <span className="text-xs text-red-500">*</span>
              </FieldLabel>

              <Input
                type="number"
                min={1}
                max={remainingTickets}
                step={1}
                placeholder="Masukkan jumlah tiket"
                value={quantity}
                disabled={loading}
                onChange={(event) => setQuantity(event.target.value)}
              />

              <p className="text-xs text-muted-foreground">
                Masukkan jumlah tiket yang ingin dibuat untuk reservasi ini.
                Sisa tiket yang dapat dibuat:{" "}
                <span className="font-semibold">
                  {remainingTickets.toLocaleString("id-ID")}
                </span>
              </p>
            </Field>
          </AppModal.Section>
        </div>
      </AppModal>

      {/* KONFIRMASI PEMBUATAN TIKET */}
      <AppModal
        open={showConfirmation}
        onClose={() => {
          if (!loading) setShowConfirmation(false);
        }}
        title="Konfirmasi Pembuatan Tiket"
        icon={<AlertCircle size={18} />}
        className="max-w-md"
        footer={
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="destructive"
              onClick={() => setShowConfirmation(false)}
              disabled={loading}
            >
              Batal
            </Button>

            <Button
              type="button"
              variant="primer"
              onClick={() => void handleConfirmCreate()}
              disabled={!canCreateTicket || loading}
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Membuat Tiket...
                </>
              ) : (
                <>
                  <Ticket size={14} />
                  Ya, Buat Tiket
                </>
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Apakah Anda yakin ingin membuat tiket dengan jumlah berikut?
          </p>

          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Total Tiket Pesanan
              </span>
              <span className="font-semibold tabular-nums">
                {totalTicketCount.toLocaleString("id-ID")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Tiket Sudah Dibuat
              </span>
              <span className="font-semibold tabular-nums">
                {createdTicketCount.toLocaleString("id-ID")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Akan Dibuat
              </span>
              <span className="font-semibold tabular-nums text-primary">
                {parsedQuantity.toLocaleString("id-ID")} tiket
              </span>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">
                  Sisa Setelah Pembuatan
                </span>
                <span className="font-semibold tabular-nums">
                  {(
                    remainingTickets - parsedQuantity
                  ).toLocaleString("id-ID")}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Pastikan jumlah tiket sudah sesuai. Proses pembuatan tiket akan
            dijalankan setelah Anda menekan tombol Ya, Buat Tiket.
          </p>
        </div>
      </AppModal>
    </>
  );
};

export default CreateTicketModal;
