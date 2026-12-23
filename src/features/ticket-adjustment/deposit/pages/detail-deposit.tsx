import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import { formatDateTime, formatRupiah } from "@/lib/utils";
import {
  ListChecks,
  Ticket,
  Wallet,
  SlidersHorizontal,
  Receipt,
  Plus,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import TicketAdjustmentApprovalFooter from "../../components/ticket-adjustment-approval-footer";
import { useErrorToast } from "../../hooks/use-error-toast";
import { useTicketAdjustmentDetail } from "../../hooks/use-ticket-adjustment-detail";
import DepositAdjustmentList from "../components/deposit-adjustment-list";
import DepositAdjustmentModal from "../components/deposit-adjustment-modal";
import DepositSourceTickets from "../components/deposit-source-tickets";
import { getDepositDetail } from "../service/deposit-service";
import { depositSourceTypeLabels } from "../types/deposit";

type DepositDetailFieldsProps = {
  fields: readonly (readonly [string, ReactNode])[];
};

const statusLabels: Record<string, string> = {
  active: "Aktif",
  inactive: "Tidak Aktif",
  approved: "Disetujui",
  rejected: "Ditolak",
  pending: "Menunggu Persetujuan",
  cancelled: "Dibatalkan",
  completed: "Selesai",
  done: "Selesai",
  waiting_finance_supervisor:
    "Menunggu Persetujuan Supervisor FA",
};

function DepositStatusBadge({
  status,
  label,
}: {
  status?: string | null;
  label?: string | null;
}) {
  if (!status) return "-";

  const normalizedStatus = status.toLowerCase();

  const isSuccess = [
    "active",
    "approved",
    "completed",
    "done",
  ].includes(normalizedStatus);

  const isPending =
    normalizedStatus.startsWith("waiting") ||
    normalizedStatus === "pending";

  const isRejected = [
    "rejected",
    "cancelled",
  ].includes(normalizedStatus);

  const colorClass = isSuccess
    ? "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400"
    : isPending
      ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400"
      : isRejected
        ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400"
        : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

  return (
    <Badge
      variant="muted"
      className={`h-auto max-w-full whitespace-normal text-left capitalize ${colorClass}`}
    >
      {label ||
        statusLabels[normalizedStatus] ||
        status.replaceAll("_", " ")}
    </Badge>
  );
}

function DepositDetailFields({
  fields,
}: DepositDetailFieldsProps) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
      {fields.map(([label, value]) => (
        <div
          key={label}
          className="min-w-0 space-y-1"
        >
          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </dt>

          <dd className="wrap-break-word text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
            {value == null || value === ""
              ? "-"
              : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DepositEmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex min-h-24 items-center justify-center rounded-xl border border-dashed p-5">
      <p className="text-center text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  );
}

function formatReference(name: string | null, id: number | null) {
  return name || (id == null ? "-" : `ID ${id}`);
}

function formatDepositType(value: string | null) {
  return value?.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase()) || "-";
}

function DepositRecordList<T extends { id: number }>({
  records,
  emptyMessage,
  getFields,
}: {
  records: T[];
  emptyMessage: string;
  getFields: (record: T) => DepositDetailFieldsProps["fields"];
}) {
  if (records.length === 0) {
    return (
      <DepositEmptyState message={emptyMessage} />
    );
  }

  return (
    <div className="space-y-3">
      {records.map((record) => (
        <article key={record.id} className="rounded-xl border">
          <DepositDetailFields fields={getFields(record)} />
        </article>
      ))}
    </div>
  );
}

export default function DepositDetailPage() {
  const navigate = useNavigate();
  const [adjustmentDepositId, setAdjustmentDepositId] = useState<number | null>(null);
  const canCreateAdjustment = hasPermission("deposit.create");

  const { detail, error, retry } =
    useTicketAdjustmentDetail(
      getDepositDetail,
      "Deposit tidak ditemukan.",
      "Gagal memuat detail deposit.",
    );

  useErrorToast(error);

  const sources = detail?.sources ?? [];

  const allocations = detail?.allocations ?? [];

  const ledgers = detail?.ledgers ?? [];

  return (
    <DetailPageLayout
      icon={Wallet}
      title="Detail Deposit"
      subtitle={detail?.deposit_number}
      onClose={() =>
        navigate("/ticket-adjustment/deposit")
      }
    >
      {/* LOADING START */}
      {!detail && !error && (
        <div
          role="status"
          className="flex min-h-[250px] flex-col items-center justify-center gap-3"
        >
          <div
            aria-hidden="true"
            className="size-8 animate-spin rounded-full border-4 border-primer-60 border-t-transparent"
          />

          <p className="text-sm text-muted-foreground">
            Memuat detail deposit...
          </p>
        </div>
      )}
      {/* LOADING END */}

      {/* ERROR START */}
      {!detail && error && (
        <div className="flex min-h-[250px] items-center justify-center p-5">
          <p className="text-sm text-muted-foreground">
            Gagal memuat detail deposit.
          </p>
        </div>
      )}
      {/* ERROR END */}

      {detail && (
        <>
          {/* INFORMASI DEPOSIT START */}
          <DetailSection
            icon={Wallet}
            title="Informasi Deposit"
          >
            <DepositDetailFields
              fields={[
                [
                  "Nomor Deposit",
                  detail.deposit_number,
                ],
                [
                  "Saldo Deposit",
                  <span key="balance" className="text-lg font-bold text-green-600 dark:text-green-400">
                    {formatRupiah(detail.balance)}
                  </span>,
                ],
                [
                  "Pelanggan",
                  formatReference(detail.customer_name, detail.customer_id),
                ],
                [
                  "Partner",
                  formatReference(detail.partner_name, detail.partner_id),
                ],
                [
                  "Cabang Partner",
                  formatReference(detail.partner_branch_name, detail.partner_branch_id),
                ],
                ["Tanggal Dibuat", formatDateTime(detail.created_at)],
                [
                  "Status",
                  <DepositStatusBadge
                    key="status"
                    status={detail.status}
                  />,
                ],
              ]}
            />
          </DetailSection>
          {/* INFORMASI DEPOSIT END */}

          {/* SUMBER DEPOSIT START */}
          <DetailSection
            icon={Ticket}
            title="Sumber Deposit"
            variant="orange"
          >
            <div className="space-y-4 p-5">
              {sources.length === 0 ? (
                <DepositEmptyState
                  message="Belum ada sumber deposit."
                />
              ) : (
                sources.map((source) => {
                  const tickets = source.tickets ?? [];

                  return (
                    <article
                      key={source.id}
                      className="overflow-hidden rounded-xl border"
                    >
                      <DepositDetailFields
                        fields={[
                          [
                            "Sales Order",
                            formatReference(source.sales_order_number, source.sales_order_id),
                          ],
                          ["Jenis Sumber", depositSourceTypeLabels[source.source_type] ?? formatDepositType(source.source_type)],
                          ["ID Sumber", source.id],
                          ["Nomor Deposit", formatReference(source.deposit_number, source.deposit_id)],
                          [
                            "Nominal",
                            formatRupiah(
                              source.amount,
                            ),
                          ],
                          [
                            "Status",
                            <DepositStatusBadge
                              key="status"
                              status={source.status}
                              label={
                                source.status_label
                              }
                            />,
                          ],
                          ["Tanggal Dibuat", formatDateTime(source.created_at)],
                        ]}
                      />

                      <TicketAdjustmentApprovalFooter
                        document="DepositSource"
                        id={source.id}
                        referenceNumber={`${source.sales_order_number || source.deposit_number} (Sumber ${source.id})`}
                        onRefresh={retry}
                        inline
                      />

                      {tickets.length > 0 && (
                        <DepositSourceTickets tickets={tickets} className="border-t" />
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </DetailSection>
          {/* SUMBER DEPOSIT END */}

          {/* PENYESUAIAN DEPOSIT START */}
          <DetailSection
            icon={SlidersHorizontal}
            title="Penyesuaian Deposit"
            action={canCreateAdjustment && (
              <Button
                type="button"
                variant="success"
                size="sm"
                disabled={!(Number(detail.balance) > 0)}
                onClick={() => setAdjustmentDepositId(detail.id)}
              >
                <Plus aria-hidden="true" /> Gunakan Deposit
              </Button>
            )}
          >
            <div className="p-5">
              <DepositAdjustmentList key={detail.id} depositId={detail.id} />
            </div>
            {canCreateAdjustment && adjustmentDepositId === detail.id && (
              <DepositAdjustmentModal
                deposit={detail}
                onClose={() => setAdjustmentDepositId(null)}
                onSaved={() => {
                  setAdjustmentDepositId(null);
                  retry();
                }}
              />
            )}
          </DetailSection>
          {/* PENYESUAIAN DEPOSIT END */}

          {/* PENGGUNAAN DEPOSIT START */}
          <DetailSection
            icon={Receipt}
            title="Penggunaan Deposit"
          >
            <div className="p-5">
              <DepositRecordList
                records={allocations}
                emptyMessage="Belum ada penggunaan deposit."
                getFields={(allocation) => [
                  ["Nomor Penggunaan", allocation.allocation_reference],
                  ["Nomor Invoice", formatReference(allocation.invoice_number, allocation.invoice_id)],
                  ["ID Pembayaran", allocation.payment_id],
                  ["Nominal", formatRupiah(allocation.amount)],
                  ["Saldo Deposit Sebelum", formatRupiah(allocation.deposit_balance_before)],
                  ["Saldo Deposit Sesudah", formatRupiah(allocation.deposit_balance_after)],
                  ["Sisa Tagihan Sebelum", formatRupiah(allocation.invoice_outstanding_before)],
                  ["Sisa Tagihan Sesudah", formatRupiah(allocation.invoice_outstanding_after)],
                  ["Sumber Penggunaan", formatDepositType(allocation.trigger_source)],
                  ["Tanggal Dibuat", formatDateTime(allocation.created_at)],
                  ["Status", <DepositStatusBadge key="status" status={allocation.status} />],
                ]}
              />
            </div>
          </DetailSection>
          {/* PENGGUNAAN DEPOSIT END */}

          {/* MUTASI DEPOSIT START */}
          <DetailSection
            icon={ListChecks}
            title="Mutasi Deposit"
            variant="green"
          >
            <div className="p-5">
              {ledgers.length === 0 ? (
                <DepositEmptyState
                  message="Belum ada mutasi deposit."
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted text-xs text-muted-foreground">
                      <tr>
                        <th
                          scope="col"
                          className="w-12 px-4 py-3 text-center"
                        >
                          No.
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Tanggal
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Transaksi
                        </th>

                        <th scope="col" className="whitespace-nowrap px-4 py-3">
                          Referensi
                        </th>

                        <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">
                          Jumlah
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 text-right"
                        >
                          Nominal
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 text-right"
                        >
                          Saldo Sebelum
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 text-right"
                        >
                          Saldo Sesudah
                        </th>

                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3"
                        >
                          Status Persetujuan
                        </th>
                        <th scope="col" className="whitespace-nowrap px-4 py-3">
                          ID Petugas
                        </th>
                        <th scope="col" className="whitespace-nowrap px-4 py-3">
                          Tanggal Dibuat
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y">
                      {ledgers.map(
                        (ledger, index) => (
                          <tr
                            key={ledger.id}
                            className="transition-colors hover:bg-muted/30"
                          >
                            <td className="px-4 py-3 text-center text-muted-foreground">
                              {index + 1}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3">
                              {formatDateTime(
                                ledger.transaction_date,
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 capitalize">
                              {formatDepositType(ledger.transaction_type)}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3">
                              {[
                                ledger.reference_type ? formatDepositType(ledger.reference_type) : null,
                                ledger.reference_id != null ? `ID ${ledger.reference_id}` : null,
                              ].filter(Boolean).join(" · ") || "-"}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                              {formatRupiah(ledger.quantity, false)}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                              {formatRupiah(
                                ledger.amount,
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              {formatRupiah(
                                ledger.balance_before,
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                              {formatRupiah(
                                ledger.balance_after,
                              )}
                            </td>

                            <td className="px-4 py-3">
                              <DepositStatusBadge
                                status={
                                  ledger.approval_status
                                }
                              />
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              {ledger.actor_id ?? "-"}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              {formatDateTime(ledger.created_at)}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </DetailSection>
          {/* MUTASI DEPOSIT END */}
        </>
      )}
    </DetailPageLayout>
  );
}
