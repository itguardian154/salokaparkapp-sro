import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { Loader2, Upload } from "lucide-react";
import { useId, type FormEvent } from "react";
import { MAX_REFUND_PROOF_SIZE_MB, useUploadBuktiBayar } from "../hooks/use-upload-bukti-bayar";

type UploadBuktiBayarModalProps = {
  refundId: number;
  onClose: () => void;
  onUploaded: () => void;
};

export default function UploadBuktiBayarModal({ refundId, onClose, onUploaded }: UploadBuktiBayarModalProps) {
  const formId = useId();
  const fileId = useId();
  const statusId = `${fileId}-status`;
  const { selectProof, submitProof, canSubmit, submitting, error } = useUploadBuktiBayar(refundId);

  function handleClose() {
    if (!submitting) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await submitProof()) {
      toast.add({ title: "Bukti bayar berhasil diunggah", type: "success" });
      onUploaded();
    }
  }

  return (
    <AppModal
      open
      onClose={handleClose}
      title="Upload Bukti Bayar"
      icon={<Upload size={18} aria-hidden="true" />}
      className="max-w-lg"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="destructive" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="success" disabled={!canSubmit}>
            {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
            {submitting ? "Mengunggah..." : "Upload Bukti Bayar"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={(event) => void handleSubmit(event)}>
        <Field>
          <FieldLabel htmlFor={fileId}>File bukti bayar</FieldLabel>
          <Input
            id={fileId}
            name="proof"
            type="file"
            aria-describedby={statusId}
            onChange={(event) => selectProof(event.currentTarget.files?.[0] ?? null)}
            disabled={submitting}
            required
            className="file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:font-medium file:text-emerald-800 dark:file:bg-emerald-500/15 dark:file:text-emerald-200"
          />
          {error ? (
            <p id={statusId} role="alert" className="text-sm text-destructive">{error}</p>
          ) : (
            <p id={statusId} className="text-sm text-muted-foreground">
              Ukuran file maksimal {MAX_REFUND_PROOF_SIZE_MB} MB.
            </p>
          )}
        </Field>
      </form>
    </AppModal>
  );
}
