import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import axios from "axios";
import { Loader2, Upload } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { uploadRecommendationLetter } from "../service/invoice-service";

type Props = {
  invoiceId: number;
  invoiceNumber: string;
  onClose: () => void;
  onUploaded: () => void;
};

type UploadErrorResponse = {
  message?: string;
  errors?: { recommendation_letter?: string[] };
};

export default function UploadSuratRekomendasi({
  invoiceId,
  invoiceNumber,
  onClose,
  onUploaded,
}: Props) {
  const formId = useId();
  const fileId = `${formId}-file`;
  const submittingRef = useRef(false);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  function handleClose() {
    if (!submittingRef.current) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setError(undefined);
    try {
      await uploadRecommendationLetter(invoiceId, file);
    } catch (uploadError) {
      const response = axios.isAxiosError<UploadErrorResponse>(uploadError)
        ? uploadError.response?.data
        : undefined;
      setError(
        response?.errors?.recommendation_letter?.[0] ||
        response?.message ||
        "Surat rekomendasi gagal diunggah.",
      );
      return;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }

    onUploaded();
  }

  return (
    <AppModal
      open
      onClose={handleClose}
      title="Upload Surat Rekomendasi"
      icon={<Upload size={18} aria-hidden="true" />}
      className="max-w-lg"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="destructive" onClick={handleClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="success" disabled={!file || submitting}>
            {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            {submitting ? "Mengunggah..." : "Upload"}
          </Button>
        </div>
      }
    >
      <p className="mb-3 text-sm text-muted-foreground">Invoice {invoiceNumber}</p>
      <form id={formId} onSubmit={handleSubmit}>
        <Field>
          <FieldLabel htmlFor={fileId}>File surat rekomendasi</FieldLabel>
          <Input
            id={fileId}
            name="recommendation_letter"
            type="file"
            required
            disabled={submitting}
            onChange={(event) => {
              setFile(event.currentTarget.files?.[0] ?? null);
              setError(undefined);
            }}
            className="file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:font-medium file:text-emerald-800 dark:file:bg-emerald-500/15 dark:file:text-emerald-200"
          />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </Field>
      </form>
    </AppModal>
  );
}
