import { useMemo, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import type { Ticket } from "@/features/reservasi/tiket/types/tiket";
import { getTicketVisitDate } from "@/features/reservasi/tiket/utils/ticket-date";
import { formatTanggal } from "@/lib/utils";
import { rescheduleTickets } from "../service/reschedule-service";
import type { ReschedulePreviewRow } from "../types/reschedule";

dayjs.extend(customParseFormat);

function parseDate(value: string | null) {
  const date = typeof value === "string" ? value.trim().split(/[T ]/, 1)[0] : "";
  const parsed = dayjs(date, ["YYYY-MM-DD", "DD-MM-YYYY", "DD/MM/YYYY"], true);
  return parsed.isValid() ? parsed.startOf("day").toDate() : undefined;
}

function groupTickets(tickets: Ticket[]) {
  const groups = new Map<string, ReschedulePreviewRow>();
  for (const ticket of tickets) {
    const previousDate = parseDate(getTicketVisitDate(ticket));
    const dateLabel = previousDate ? formatTanggal(previousDate) : null;
    const productName = ticket.product_name?.trim() || "Nama produk belum tersedia";
    const key = JSON.stringify([ticket.product_id, productName, dateLabel]);
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { key, productName, previousDate: dateLabel, count: 1 });
  }
  return [...groups.values()];
}

export interface UseRescheduleTiketOptions {
  salesOrderId: number;
  arrivalDate: string | null;
  tickets: Ticket[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function useRescheduleTiket({ salesOrderId, arrivalDate, tickets, onClose, onSuccess }: UseRescheduleTiketOptions) {
  const canCreateReschedule = hasPermission("ticket-reschedule.create");
  const [datePlan, setDatePlan] = useState<Date>();
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const previewRows = useMemo(() => groupTickets(tickets), [tickets]);
  const minDate = parseDate(arrivalDate);
  const selectedDate = minDate && datePlan && datePlan >= minDate ? datePlan : undefined;
  const canSubmit = canCreateReschedule && !submitting && Boolean(selectedDate) && tickets.length > 0;

  const close = () => {
    if (!submitLock.current) onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || !selectedDate || submitLock.current) return;

    submitLock.current = true;
    setSubmitting(true);
    try {
      try {
        await rescheduleTickets(salesOrderId, {
          date_plan: formatTanggal(selectedDate, "YYYY-MM-DD"),
          mode: "selected",
          ticket_ids: tickets.map((ticket) => ticket.id),
        });
      } catch (error) {
        const message = axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message
          : error instanceof Error ? error.message : undefined;
        toast.add({
          title: "Gagal menyimpan reschedule",
          description: typeof message === "string" ? message : undefined,
          type: "error",
        });
        return;
      }

      toast.add({ title: "Perubahan jadwal tiket berhasil disimpan.", type: "success" });
      try {
        await onSuccess();
      } finally {
        onClose();
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  return { minDate, selectedDate, setDatePlan, previewRows, submitting, canSubmit, close, submit };
}
