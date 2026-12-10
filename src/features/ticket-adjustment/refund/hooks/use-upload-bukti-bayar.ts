import axios from "axios";
import { useRef, useState } from "react";
import { uploadRefundProof } from "../service/refund-service";

export const MAX_REFUND_PROOF_SIZE_MB = 10;
const maxProofSize = MAX_REFUND_PROOF_SIZE_MB * 1024 * 1024;

type UploadErrorResponse = {
  message?: string;
  errors?: { proof?: string[] };
};

export function useUploadBuktiBayar(refundId: number) {
  const [proof, setProof] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const submitLock = useRef(false);
  const canSubmit = proof !== null && proof.size <= maxProofSize && !submitting;

  function selectProof(file: File | null) {
    setProof(file);
    setError(file && file.size > maxProofSize ? `File melebihi batas ${MAX_REFUND_PROOF_SIZE_MB} MB.` : undefined);
  }

  async function submitProof() {
    if (!canSubmit || !proof || submitLock.current) return false;

    submitLock.current = true;
    setSubmitting(true);
    setError(undefined);
    try {
      await uploadRefundProof(refundId, proof);
      return true;
    } catch (error) {
      const response = axios.isAxiosError<UploadErrorResponse>(error) ? error.response?.data : undefined;
      const message = response?.errors?.proof?.[0] ?? response?.message ??
        (error instanceof Error ? error.message : undefined);
      setError(message || "Bukti bayar gagal diunggah.");
      return false;
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return { selectProof, submitProof, canSubmit, submitting, error };
}
