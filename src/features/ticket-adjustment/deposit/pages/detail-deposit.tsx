import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatRupiah } from "@/lib/utils";
import { ListChecks, Ticket, Wallet } from "lucide-react";
import TicketAdjustmentDetailLayout, {
  TicketAdjustmentDetailFields,
} from "../../components/ticket-adjustment-detail-layout";
import { useTicketAdjustmentDetail } from "../../hooks/use-ticket-adjustment-detail";
import { getDepositDetail } from "../service/deposit-service";

const sourceTypeLabels: Record<string, string> = { ticket: "Tiket", reservation: "Reservasi" };

export default function DepositDetailPage() {
  const { detail, error } = useTicketAdjustmentDetail(
    getDepositDetail,
    "Deposit tidak ditemukan.",
    "Gagal memuat detail deposit.",
  );
  const sources = detail?.sources ?? [];
  const ledgers = detail?.ledgers ?? [];
  const statusBadge = detail && (
    <Badge variant="muted" className="capitalize">{detail.status.replaceAll("_", " ")}</Badge>
  );

  return (
    <TicketAdjustmentDetailLayout
      icon={Wallet}
      title="Detail Deposit"
      subtitle={detail?.deposit_number}
      listPath="/ticket-adjustment/deposit"
      loadingText={!detail ? "Memuat detail deposit..." : undefined}
      error={error}
      errorAsToast
    >
      {detail && (
        <>
          <DetailSection icon={Wallet} title="Informasi Deposit">
            <TicketAdjustmentDetailFields fields={[
              ["Nomor Deposit", detail.deposit_number],
              ["Saldo Deposit", formatRupiah(detail.balance)],
              ["Pelanggan", detail.customer_name],
              ["Partner", detail.partner_name],
              ["Cabang Partner", detail.partner_branch_name],
              ["Dibuat Pada", formatDateTime(detail.created_at)],
              ["Status", statusBadge],
            ]} />
          </DetailSection>

          <DetailSection icon={Ticket} title="Sumber Deposit" variant="orange">
            <div className="space-y-3 p-5">
              {sources.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada sumber deposit.</p>
              ) : sources.map((source) => (
                <article key={source.id} className="rounded-xl border">
                  <TicketAdjustmentDetailFields fields={[
                    ["Sales Order", source.sales_order_number],
                    ["Jenis Sumber", sourceTypeLabels[source.source_type] || source.source_type],
                    ["Nominal", formatRupiah(source.amount)],
                    ["Status", source.status_label || source.status.replaceAll("_", " ")],
                    ["Diajukan Pada", formatDateTime(source.created_at)],
                  ]} />
                  {source.tickets && source.tickets.length > 0 && (
                    <details className="border-t px-5 py-3 text-sm">
                      <summary className="cursor-pointer font-medium">Tiket ({source.tickets.length})</summary>
                      <ul className="mt-2 max-h-52 divide-y overflow-y-auto">
                        {source.tickets.map((ticket) => (
                          <li key={ticket.barcode} className="flex justify-between gap-3 py-2">
                            <span className="break-all font-mono text-xs">{ticket.barcode}</span>
                            <span className="shrink-0">{formatRupiah(ticket.unit_price)}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </article>
              ))}
            </div>
          </DetailSection>

          <DetailSection icon={ListChecks} title="Mutasi Deposit" variant="green">
            <div className="p-5">
              {ledgers.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada mutasi deposit.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted text-xs text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-3 py-2">Tanggal</th>
                        <th scope="col" className="px-3 py-2">Transaksi</th>
                        <th scope="col" className="px-3 py-2">Nominal</th>
                        <th scope="col" className="px-3 py-2">Saldo Sebelum</th>
                        <th scope="col" className="px-3 py-2">Saldo Sesudah</th>
                        <th scope="col" className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {ledgers.map((ledger) => (
                        <tr key={ledger.id}>
                          <td className="whitespace-nowrap px-3 py-2">{formatDateTime(ledger.transaction_date)}</td>
                          <td className="px-3 py-2 capitalize">{ledger.transaction_type.replaceAll("_", " ").toLowerCase()}</td>
                          <td className="whitespace-nowrap px-3 py-2">{formatRupiah(ledger.amount)}</td>
                          <td className="whitespace-nowrap px-3 py-2">{formatRupiah(ledger.balance_before)}</td>
                          <td className="whitespace-nowrap px-3 py-2">{formatRupiah(ledger.balance_after)}</td>
                          <td className="px-3 py-2 capitalize">{ledger.approval_status.replaceAll("_", " ").toLowerCase()}</td>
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
