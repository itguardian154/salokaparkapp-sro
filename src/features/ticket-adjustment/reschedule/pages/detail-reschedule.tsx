import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { formatTanggal } from "@/lib/utils";
import { CalendarClock, CalendarDays, Ticket } from "lucide-react";
import TicketAdjustmentDetailLayout, {
  TicketAdjustmentDetailFields,
} from "../../components/ticket-adjustment-detail-layout";
import { useTicketAdjustmentDetail } from "../../hooks/use-ticket-adjustment-detail";
import ApproveReschedule from "../components/approve-reschedule";
import { getRescheduleDetail } from "../service/reschedule-service";

export default function RescheduleDetailPage() {
  const { detail, error, retry } = useTicketAdjustmentDetail(
    getRescheduleDetail,
    "Pengajuan reschedule tidak ditemukan.",
    "Gagal memuat detail reschedule.",
  );
  const statusBadge = detail && (
    <Badge variant="muted" className="max-w-full whitespace-normal">
      {detail.status_label || detail.status.replaceAll("_", " ")}
    </Badge>
  );

  return (
    <TicketAdjustmentDetailLayout
      icon={CalendarClock}
      title="Detail Reschedule"
      subtitle={detail?.reschedule_number}
      listPath="/ticket-adjustment/reschedule"
      loadingText={!detail ? "Memuat detail reschedule..." : undefined}
      error={error}
      errorAsToast
      footer={detail?.status === "waiting_for_reschedule" && (
        <ApproveReschedule
          key={detail.id}
          id={detail.id}
          referenceNumber={detail.reschedule_number}
          onRefresh={retry}
        />
      )}
    >
      {detail && (
        <>
          <DetailSection icon={CalendarDays} title="Informasi Reschedule">
            <TicketAdjustmentDetailFields fields={[
              ["Sales Order", detail.sales_order?.sales_order_number],
              ["Pelanggan", detail.sales_order?.customer_name],
              ["Jadwal Diajukan", formatTanggal(detail.requested_date)],
              ["Tanggal Pengajuan", formatTanggal(detail.created_at)],
              ["Status", statusBadge],
              ...(detail.reason ? [["Alasan Reschedule", detail.reason] as const] : []),
            ]} />
          </DetailSection>

          <DetailSection icon={Ticket} title={`Tiket Reschedule (${detail.tickets.length})`} variant="orange">
            <div className="p-5">
              {detail.tickets.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada tiket pada pengajuan ini.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <tr>
                        <th scope="col" className="px-3 py-2">No.</th>
                        <th scope="col" className="px-3 py-2">Tiket</th>
                        <th scope="col" className="px-3 py-2">Jadwal Sebelumnya</th>
                        <th scope="col" className="px-3 py-2">Jadwal Diajukan</th>
                        <th scope="col" className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      {detail.tickets.map((entry, index) => (
                        <tr key={entry.reschedule_id}>
                          <td className="px-3 py-2 tabular-nums">{index + 1}</td>
                          <td className="px-3 py-2">
                            <div className="font-medium">{entry.ticket?.product_name || "-"}</div>
                            <div className="font-mono text-xs text-muted-foreground">
                              {entry.ticket?.barcode || `ID ${entry.sales_order_ticket_id}`}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">{formatTanggal(entry.previous_date)}</td>
                          <td className="whitespace-nowrap px-3 py-2">{formatTanggal(entry.requested_date)}</td>
                          <td className="px-3 py-2">
                            <Badge variant="muted">{entry.status_label || entry.status.replaceAll("_", " ")}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </DetailSection>
        </>
      )}
    </TicketAdjustmentDetailLayout>
  );
}
