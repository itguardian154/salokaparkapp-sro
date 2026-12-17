import axios from "axios";
import { useRef, useState } from "react";
import { requestSalesRefundUpdate, updateRefund } from "../service/refund-update-service";
import type { RefundDetail, UpdateRefundPayload } from "../types/refund";

type RefundUpdateErrorResponse = {
  message?: string;
  errors?: Record<string, string[]>;
};

export function useRefundUpdate(refundId: number) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const submitLock = useRef(false);

  async function submit(action: () => Promise<RefundDetail | void>, fallbackMessage: string) {
    if (submitLock.current) return;

    submitLock.current = true;
    setSubmitting(true);
    setError(undefined);

    try {
      const detail = await action();
      return { detail: detail || undefined };
    } catch (error) {
      const response = axios.isAxiosError<RefundUpdateErrorResponse>(error) ? error.response?.data : undefined;
      const validationError = Object.values(response?.errors ?? {}).flat()[0];
      const message = validationError || response?.message ||
        (error instanceof Error ? error.message : undefined);
      setError(message || fallbackMessage);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return {
    submitting,
    error,
    requestUpdate: (notes: string | null) => submit(
      () => requestSalesRefundUpdate(refundId, notes),
      "Permintaan update refund gagal dikirim.",
    ),
    saveUpdate: (payload: UpdateRefundPayload) => submit(
      () => updateRefund(refundId, payload),
      "Perubahan data refund gagal disimpan.",
    ),
  };
}
