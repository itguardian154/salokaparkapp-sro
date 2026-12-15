import AppModal from "@/components/base-modal";
import { formatTanggal } from "@/lib/utils";
import type { ReschedulePreviewRow } from "../types/reschedule";

interface RescheduleTicketPreviewProps {
  salesOrderNumber: string;
  arrivalDate?: Date;
  selectedDate?: Date;
  ticketCount: number;
  rows: ReschedulePreviewRow[];
}

export default function RescheduleTicketPreview({
  salesOrderNumber, arrivalDate, selectedDate, ticketCount, rows,
}: RescheduleTicketPreviewProps) {
  return (
    <AppModal.Section title="Preview Reschedule">
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Nomor Sales Order</dt>
          <dd className="break-words font-medium">{salesOrderNumber || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Tiket Dipilih</dt>
          <dd className="font-medium tabular-nums">{ticketCount.toLocaleString("id-ID")}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Tanggal Kedatangan</dt>
          <dd className="font-medium">{arrivalDate ? formatTanggal(arrivalDate) : "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Jadwal Baru</dt>
          <dd className="font-medium">{selectedDate ? formatTanggal(selectedDate) : "Belum dipilih"}</dd>
        </div>
      </dl>
      {rows.length > 0 && (
        <div className="mt-3 max-h-48 overflow-auto rounded-lg border">
          <table className="w-full text-left text-sm" aria-label="Rincian tiket terpilih">
            <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Produk</th>
                <th scope="col" className="whitespace-nowrap px-3 py-2 font-medium">Jadwal Sebelumnya</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(({ key, productName, previousDate, count }) => (
                <tr key={key}>
                  <td className="px-3 py-2">{productName}</td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{previousDate ?? "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{count.toLocaleString("id-ID")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppModal.Section>
  );
}
