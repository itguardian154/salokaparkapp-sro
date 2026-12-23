import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { createTicketAddition, previewTicketAddition } from "../service/ticket-additions-service";
import type {
  CreateTicketAdditionPayload,
  TicketAdditionPreview,
  TicketAdditionResponse,
} from "../types/ticket-additions";
import { getTicketErrorMessage } from "../utils/ticket-error";

type AdditionAction = "preview" | "submit";

function showAdditionError(titleFallback: string, response?: TicketAdditionResponse, fallback?: string) {
  const errors = [...new Set(Object.values(response?.errors ?? {}).flat())];
  const title = response?.message || (errors.length ? "Validasi gagal." : titleFallback);
  const description = errors.length ? errors.join(" ") : fallback;
  toast.add({ title, description: description === title ? undefined : description, type: "error" });
}

export function useCreateTicketAddition(
  salesOrderId: number,
  onSuccess: (signal: AbortSignal) => Promise<void>,
) {
  const canCreateTicketAddition = hasPermission("ticket-addition.create");
  const [action, setAction] = useState<AdditionAction>();
  const [preview, setPreview] = useState<TicketAdditionPreview>();
  const requestLock = useRef(false);
  const lifecycle = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    lifecycle.current = controller;
    return () => controller.abort();
  }, [salesOrderId]);

  async function runRequest(nextAction: AdditionAction, payload: CreateTicketAdditionPayload) {
    const signal = lifecycle.current?.signal;
    if (!canCreateTicketAddition || !signal || signal.aborted || requestLock.current) return;

    const failureMessage = nextAction === "preview"
      ? "Gagal memuat preview tiket OTS."
      : "Gagal menambahkan tiket OTS.";
    requestLock.current = true;
    setAction(nextAction);
    try {
      try {
        if (nextAction === "preview") {
          const response = await previewTicketAddition(salesOrderId, payload, signal);
          if (signal.aborted) return;
          if (response?.success === false || (!response?.data && response?.success !== true)) {
            showAdditionError(failureMessage, response);
          } else {
            setPreview({ payload, data: response.data });
          }
          return;
        }

        const response = await createTicketAddition(salesOrderId, payload);
        if (signal.aborted) return;
        if (response?.success === false) {
          showAdditionError(failureMessage, response);
          return;
        }
      } catch (error) {
        if (!signal.aborted) {
          const response = axios.isAxiosError<TicketAdditionResponse>(error) ? error.response?.data : undefined;
          showAdditionError(failureMessage, response, getTicketErrorMessage(error, failureMessage));
        }
        return;
      }

      setPreview(undefined);
      toast.add({ title: "Tiket OTS berhasil ditambahkan.", type: "success" });
      try {
        await onSuccess(signal);
      } catch {
        if (!signal.aborted) {
          toast.add({ title: "Detail reservasi belum berhasil diperbarui.", type: "warning" });
        }
      }
    } finally {
      requestLock.current = false;
      if (!signal.aborted) setAction(undefined);
    }
  }

  return {
    preview,
    previewing: action === "preview",
    submitting: action === "submit",
    requestPreview: (payload: CreateTicketAdditionPayload) => runRequest("preview", payload),
    clearPreview: () => {
      if (!requestLock.current) setPreview(undefined);
    },
    submit: () => {
      if (preview) return runRequest("submit", preview.payload);
    },
  };
}
