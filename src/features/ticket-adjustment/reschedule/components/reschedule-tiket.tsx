import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { CalendarClock, Loader2 } from "lucide-react";

import AppModal from "@/components/base-modal";
import DateRangePicker from "@/components/date-range-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import RingkasanTiketTerpilih from "@/features/reservasi/components/ringkasan-tiket-terpilih";
import { rescheduleTickets, type Ticket } from "@/features/reservasi/service/tiket-service";
import { formatTanggal } from "@/lib/utils";

interface RescheduleTiketModalProps {
    salesOrderId: number;
    tickets: Ticket[];
    onClose: () => void;
    onSuccess: () => Promise<void>;
}

export default function RescheduleTiketModal({ salesOrderId, tickets, onClose, onSuccess }: RescheduleTiketModalProps) {
    const [datePlan, setDatePlan] = useState<Date>();
    const [submitting, setSubmitting] = useState(false);
    const submitLock = useRef(false);
    const dateId = useId();
    const formId = useId();

    const canSubmit = !submitting && datePlan !== undefined && tickets.length > 0;

    const handleClose = () => {
        if (!submitLock.current) onClose();
    };

    const handleReschedule = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!canSubmit || submitLock.current) return;

        submitLock.current = true;
        setSubmitting(true);
        try {
            await rescheduleTickets(salesOrderId, {
                date_plan: formatTanggal(datePlan, "YYYY-MM-DD"),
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
            submitLock.current = false;
            setSubmitting(false);
            return;
        }

        toast.add({ title: "Perubahan jadwal tiket berhasil disimpan.", type: "success" });
        try {
            await onSuccess();
        } finally {
            submitLock.current = false;
            setSubmitting(false);
            onClose();
        }
    };

    return (
        <AppModal
            open
            onClose={handleClose}
            title="Konfirmasi Reschedule Tiket"
            icon={<CalendarClock size={18} />}
            className="max-w-lg"
            footer={
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="destructive" onClick={handleClose} disabled={submitting}>cancel</Button>
                    <Button type="submit" form={formId} variant="success" disabled={!canSubmit}>
                        {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                        {submitting ? "Menyimpan..." : "Simpan Reschedule"}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                <RingkasanTiketTerpilih tickets={tickets} />

                <form id={formId} className="space-y-2" onSubmit={(event) => void handleReschedule(event)}>
                    <Label htmlFor={dateId}>Tanggal Jadwal Baru</Label>
                    <DateRangePicker
                        id={dateId}
                        mode="single"
                        value={datePlan}
                        onChange={setDatePlan}
                        disabled={submitting}
                    />
                </form>
            </div>
        </AppModal>
    );
}
