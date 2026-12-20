import { useId } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import AppModal from "@/components/base-modal";
import DateRangePicker from "@/components/date-range-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { formatTanggal } from "@/lib/utils";
import { useRescheduleTiket, type UseRescheduleTiketOptions } from "../hooks/use-reschedule-tiket";
import RescheduleTicketPreview from "./reschedule-ticket-preview";
import { FaSave } from "react-icons/fa";

interface RescheduleTiketModalProps extends UseRescheduleTiketOptions {
  salesOrderNumber: string;
}

export default function RescheduleTiketModal({ salesOrderNumber, ...options }: RescheduleTiketModalProps) {
  const dateId = useId();
  const formId = useId();
  const { minDate, selectedDate, setDatePlan, previewRows, submitting, canSubmit, close, submit } =
    useRescheduleTiket(options);

  return (
    <AppModal
      open
      onClose={close}
      title="Konfirmasi Reschedule Tiket"
      icon={<CalendarClock size={18} aria-hidden="true" />}
      className="max-w-lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="destructive" onClick={close} disabled={submitting}>Batal</Button>
          <Button type="submit" form={formId} variant="success" disabled={!canSubmit}>
             <FaSave size={14} />
            {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <form id={formId} className="space-y-2" onSubmit={(event) => void submit(event)}>
          <Label htmlFor={dateId}>Tanggal Reschedule</Label>
          <DateRangePicker
            id={dateId}
            aria-describedby={dateId + "-hint"}
            mode="single"
            minDate={minDate}
            value={selectedDate}
            onChange={setDatePlan}
            disabled={submitting || !minDate}
          />
          <p id={dateId + "-hint"} className="text-xs text-muted-foreground">
            {minDate
              ? "Tanggal paling awal untuk reschedule adalah " + formatTanggal(minDate) + "."
              : "Tanggal kedatangan reservasi belum tersedia."}
          </p>
        </form>
        <RescheduleTicketPreview
          salesOrderNumber={salesOrderNumber}
          arrivalDate={minDate}
          selectedDate={selectedDate}
          ticketCount={options.tickets.length}
          rows={previewRows}
        />
      </div>
    </AppModal>
  );
}
