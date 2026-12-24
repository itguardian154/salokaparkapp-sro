import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import { useEffect, useRef, useState } from "react";
import { checkPrinterConnection } from "../service/printer-service";
import { createTicketAddition, previewTicketAddition } from "../service/ticket-additions-service";
import type {
  CreateTicketAdditionPayload,
  TicketAdditionPreview,
  TicketAdditionResult,
} from "../types/ticket-additions";
import type { Ticket } from "../types/tiket";
import { getTicketErrorMessage, getTicketResponseErrorMessage } from "../utils/ticket-error";

type AdditionAction = "preview" | "submit";

function showAdditionError(title: string, description: string) {
  toast.add({ title, description: description === title ? undefined : description, type: "error" });
}

function getAddedTickets(addition: TicketAdditionResult | undefined, salesOrderId: number, quantity: number): Ticket[] {
  if (!addition || addition.sales_order_id !== salesOrderId ||
      !Number.isSafeInteger(addition.id) || addition.id <= 0 ||
      addition.quantity !== quantity || !Array.isArray(addition.tickets) ||
      addition.tickets.length !== quantity) return [];

  const { tickets } = addition;
  const matchesAddition = tickets.every((ticket) =>
    ticket?.sales_order_id === salesOrderId && ticket.sales_order_ticket_addition_id === addition.id &&
    Number.isSafeInteger(ticket.id) && ticket.id > 0 && typeof ticket.barcode === "string" &&
    Boolean(ticket.barcode.trim()) && ticket.is_printed === false && ticket.date_used == null,
  );
  const uniqueIds = new Set(tickets.map((ticket) => ticket?.id)).size === tickets.length;
  const uniqueBarcodes = new Set(tickets.map((ticket) => ticket?.barcode)).size === tickets.length;
  return matchesAddition && uniqueIds && uniqueBarcodes ? tickets : [];
}

export function useCreateTicketAddition(
  salesOrderId: number,
  printAfterSave: boolean,
  onCreated: (signal: AbortSignal, additionId: number | undefined, tickets: Ticket[]) => Promise<void>,
) {
  const canCreateTicketAddition = hasPermission("sales-order-ticket-addtional.create");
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
      let addition: TicketAdditionResult | undefined;
      try {
        if (nextAction === "preview") {
          const response = await previewTicketAddition(salesOrderId, payload, signal);
          if (signal.aborted) return;
          if (response?.success === false || (!response?.data && response?.success !== true)) {
            showAdditionError(failureMessage, getTicketResponseErrorMessage(response, failureMessage));
          } else {
            setPreview({ payload, data: response.data });
          }
          return;
        }

        if (printAfterSave) {
          try {
            await checkPrinterConnection();
          } catch {
            if (!signal.aborted) {
              toast.add({
                title: "Gagal terhubung ke aplikasi printer",
                description: "Jalankan aplikasi printer, lalu coba Tambah & Cetak Tiket lagi.",
                type: "warning",
              });
            }
            return;
          }
          if (signal.aborted) return;
        }

        const response = await createTicketAddition(salesOrderId, payload);
        if (signal.aborted) return;
        if (response?.success === false) {
          showAdditionError(failureMessage, getTicketResponseErrorMessage(response, failureMessage));
          return;
        }
        addition = response?.data;
      } catch (error) {
        if (!signal.aborted) {
          showAdditionError(failureMessage, getTicketErrorMessage(error, failureMessage));
        }
        return;
      }

      setPreview(undefined);
      const additionId = addition?.sales_order_id === salesOrderId &&
        Number.isSafeInteger(addition.id) && addition.id > 0
        ? addition.id
        : undefined;
      try {
        await onCreated(signal, additionId, getAddedTickets(addition, salesOrderId, payload.quantity));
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
