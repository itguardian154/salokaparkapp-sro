import type { Ticket } from "@/features/reservasi/tiket/types/tiket";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import axios from "axios";
import { useEffect, useMemo, useRef, useState } from "react";
import { createTicketDeposit, previewTicketDeposit } from "../service/deposit-service";
import { MAX_DEPOSIT_BARCODES, type DepositTicketPreview, type DepositTicketSelection } from "../types/deposit";

type PreviewResult = { selection: DepositTicketSelection } & (
  | { preview: DepositTicketPreview }
  | { error: string }
  | { submitted: true }
);

function getDepositError(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    const response = error.response?.data;
    return Object.values(response?.errors ?? {}).flat()[0] || response?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export function useTicketDeposit(salesOrderId: number, tickets: Ticket[]) {
  const canCreateDeposit = hasPermission("deposit.create");
  const [result, setResult] = useState<PreviewResult>();
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const selection = useMemo<DepositTicketSelection>(
    () => ({
      source_type: "ticket",
      sales_order_id: salesOrderId,
      barcodes: tickets.map((ticket) => ticket.barcode?.trim() ?? ""),
    }),
    [salesOrderId, tickets],
  );

  const { barcodes } = selection;
  const validSelection = barcodes.length > 0 && barcodes.length <= MAX_DEPOSIT_BARCODES &&
    barcodes.every(Boolean) && new Set(barcodes).size === barcodes.length;

  useEffect(() => {
    if (!canCreateDeposit || !validSelection) return;

    const controller = new AbortController();
    async function loadPreview() {
      try {
        const preview = await previewTicketDeposit(selection, controller.signal);
        if (!controller.signal.aborted) setResult({ selection, preview });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ selection, error: getDepositError(error, "Gagal memuat preview deposit.") });
        }
      }
    }

    void loadPreview();
    return () => controller.abort();
  }, [selection, validSelection, canCreateDeposit]);

  const current = result?.selection === selection ? result : undefined;
  const preview = current && "preview" in current ? current.preview : undefined;
  const submitted = Boolean(current && "submitted" in current);
  const confirmationToken = typeof preview?.confirmation_token === "string"
    ? preview.confirmation_token.trim()
    : "";
  const error = current && "error" in current
    ? current.error
    : preview?.eligible && preview.valid_count > 0 && !confirmationToken
      ? "Token konfirmasi deposit tidak tersedia."
      : undefined;
  const canSubmit = canCreateDeposit && Boolean(preview?.eligible && preview.valid_count > 0 && confirmationToken && !submitting);

  async function submitDeposit() {
    if (!canSubmit || !confirmationToken || submitLock.current) return false;
    submitLock.current = true;
    setSubmitting(true);

    try {
      await createTicketDeposit(selection, confirmationToken);
      setResult({ selection, submitted: true });
      return true;
    } catch (error) {
      setResult({ selection, error: getDepositError(error, "Gagal membuat pengajuan deposit.") });
      return false;
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return {
    preview,
    submitted,
    submitting,
    canSubmit,
    loading: canCreateDeposit && validSelection && !current,
    error: validSelection ? error : `Pilih 1–${MAX_DEPOSIT_BARCODES} tiket dengan barcode yang berbeda.`,
    submitDeposit,
  };
}
