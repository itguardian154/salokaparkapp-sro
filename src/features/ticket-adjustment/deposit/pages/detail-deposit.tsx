import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatRupiah } from "@/lib/utils";
import {
  ListChecks,
  Ticket,
  Wallet,
  SlidersHorizontal,
  Receipt,
} from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import TicketAdjustmentApprovalFooter from "../../components/ticket-adjustment-approval-footer";
import { useErrorToast } from "../../hooks/use-error-toast";
import { useTicketAdjustmentDetail } from "../../hooks/use-ticket-adjustment-detail";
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

function getDepositRecords(
  detail: unknown,
  key: string,
): Record<string, unknown>[] {
  if (!detail || typeof detail !== "object") {
    return [];
  }

  const records = (
    detail as Record<string, unknown>
  )[key];

  if (!Array.isArray(records)) return [];

  return records.filter(
    (item): item is Record<string, unknown> =>
      item !== null &&
      typeof item === "object" &&
      !Array.isArray(item),
  );
}

const depositFieldLabels: Record<string, string> = {
  deposit_number: "Nomor Deposit",
  sales_order_number: "Sales Order",
  adjustment_number: "Nomor Penyesuaian",
  allocation_number: "Nomor Penggunaan",
  adjustment_type: "Jenis Penyesuaian",
  allocation_type: "Jenis Penggunaan",
  transaction_type: "Jenis Transaksi",
  amount: "Nominal",
  balance: "Saldo",
  balance_before: "Saldo Sebelum",
  balance_after: "Saldo Sesudah",
  total_amount: "Total Nominal",
  description: "Deskripsi",
  reason: "Alasan",
  notes: "Catatan",
  status: "Status",
  approval_status: "Status Persetujuan",
  transaction_date: "Tanggal Transaksi",
};

function formatDepositField(
  key: string,
  value: unknown,
  record: Record<string, unknown>,
): ReactNode {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "-";
  }

  if (
    key === "status" ||
    key === "approval_status"
  ) {
    const label = record[`${key}_label`];

    return (
      <DepositStatusBadge
        status={String(value)}
        label={
          typeof label === "string"
            ? label
            : undefined
        }
      />
    );
  }

  const currencyFields = [
    "amount",
    "balance",
    "balance_before",
    "balance_after",
    "unit_price",
    "total_amount",
  ];

  if (
    currencyFields.includes(key) &&
    (typeof value === "string" ||
      typeof value === "number")
  ) {
    return formatRupiah(value);
  }

  if (
    (key.endsWith("_at") ||
      key.endsWith("_date") ||
      key === "date") &&
    (typeof value === "string" ||
      typeof value === "number")
  ) {
    return formatDateTime(value);
  }

  if (typeof value === "boolean") {
    return value ? "Ya" : "Tidak";
  }

  if (typeof value === "object") {
    return (
      <span className="whitespace-pre-wrap break-all text-xs">
        {JSON.stringify(value, null, 2)}
      </span>
    );
  }

  return String(value);
}

function DepositRecordList({
  records,
  emptyMessage,
}: {
  records: Record<string, unknown>[];
  emptyMessage: string;
}) {
  if (records.length === 0) {
    return (
      <DepositEmptyState message={emptyMessage} />
    );
  }

  return (
    <div className="space-y-3">
      {records.map((record, index) => {
        const fields = Object.entries(record)
          .filter(([key]) => {
            if (
              key === "id" ||
              key.endsWith("_id")
            ) {
              return false;
            }

            if (
              key.endsWith("_label") &&
              Object.prototype.hasOwnProperty.call(
                record,
                key.slice(0, -6),
              )
            ) {
              return false;
            }

            return true;
          })
          .map(
            ([key, value]) =>
              [
                depositFieldLabels[key] ||
                  key.replaceAll("_", " "),
                formatDepositField(
                  key,
                  value,
                  record,
                ),
              ] as const,
          );

        return (
          <article
            key={String(record.id ?? index)}
            className="rounded-xl border"
          >
            <DepositDetailFields fields={fields} />
          </article>
        );
      })}
    </div>
  );
}

export default function DepositDetailPage() {
  const navigate = useNavigate();

  const { detail, error, retry } =
    useTicketAdjustmentDetail(
      getDepositDetail,
      "Deposit tidak ditemukan.",
      "Gagal memuat detail deposit.",
    );

  useErrorToast(error);

  const sources = detail?.sources ?? [];

  const adjustments = getDepositRecords(
    detail,
    "adjustments",
  );

  const allocations = getDepositRecords(
    detail,
    "allocations",
  );

  const ledgers = detail?.ledgers ?? [];

  return (
    <DetailPageLayout
      icon={Wallet}
      title="Detail Deposit"
      subtitle={detail?.deposit_number}
      onClose={() =>
        navigate("/ticket-adjustment/deposit")
      }
      footer={detail && (
        <TicketAdjustmentApprovalFooter
          key={detail.id}
          document="Deposit"
          id={detail.id}
          referenceNumber={detail.deposit_number}
          onRefresh={retry}
        />
      )}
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
                  <span className="text-lg font-bold text-green-600 dark:text-green-400">
                    {formatRupiah(detail.balance)}
                  </span>,
                ],
                [
                  "Pelanggan",
                  detail.customer_name,
                ],
                [
                  "Partner",
                  detail.partner_name,
                ],
                [
                  "Cabang Partner",
                  detail.partner_branch_name,
                ],
                [
                  "Status",
                  <DepositStatusBadge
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
                  const tickets =
                    source.tickets ?? [];

                  const totalTicketPrice =
                    tickets.reduce(
                      (total, ticket) =>
                        total +
                        Number(
                          ticket.unit_price ?? 0,
                        ),
                      0,
                    );

                  return (
                    <article
                      key={source.id}
                      className="overflow-hidden rounded-xl border"
                    >
                      <DepositDetailFields
                        fields={[
                          [
                            "Sales Order",
                            source.sales_order_number,
                          ],
                          [
                            "Nominal",
                            formatRupiah(
                              source.amount,
                            ),
                          ],
                          [
                            "Status",
                            <DepositStatusBadge
                              status={source.status}
                              label={
                                source.status_label
                              }
                            />,
                          ],
                          ...(tickets.length > 0
                            ? [
                                [
                                  "Jumlah Tiket",
                                  `${tickets.length} Tiket`,
                                ] as const,
                              ]
                            : []),
                        ]}
                      />

                      {/* DAFTAR TIKET START */}
                      {tickets.length > 0 && (
                        <div className="border-t p-5">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <Ticket className="size-4 text-muted-foreground" />

                              <h4 className="text-sm font-semibold">
                                Daftar Tiket
                              </h4>
                            </div>

                            <Badge variant="muted">
                              {tickets.length} Tiket
                            </Badge>
                          </div>

                          <div className="overflow-x-auto rounded-lg border">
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
                                    Barcode
                                  </th>

                                  <th
                                    scope="col"
                                    className="whitespace-nowrap px-4 py-3 text-right"
                                  >
                                    Harga Satuan
                                  </th>
                                </tr>
                              </thead>

                              <tbody className="divide-y">
                                {tickets.map(
                                  (ticket, index) => (
                                    <tr
                                      key={`${ticket.barcode}-${index}`}
                                      className="transition-colors hover:bg-muted/30"
                                    >
                                      <td className="px-4 py-3 text-center text-muted-foreground">
                                        {index + 1}
                                      </td>

                                      <td className="whitespace-nowrap px-4 py-3 font-mono font-medium">
                                        {ticket.barcode ||
                                          "-"}
                                      </td>

                                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium">
                                        {formatRupiah(
                                          ticket.unit_price,
                                        )}
                                      </td>
                                    </tr>
                                  ),
                                )}
                              </tbody>

                              <tfoot className="border-t bg-muted/40">
                                <tr>
                                  <td
                                    colSpan={2}
                                    className="px-4 py-3 font-semibold"
                                  >
                                    Total Harga Tiket
                                  </td>

                                  <td className="whitespace-nowrap px-4 py-3 text-right font-bold">
                                    {formatRupiah(
                                      totalTicketPrice,
                                    )}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        </div>
                      )}
                      {/* DAFTAR TIKET END */}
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
          >
            <div className="p-5">
              <DepositRecordList
                records={adjustments}
                emptyMessage="Belum ada penyesuaian deposit."
              />
            </div>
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
                          Status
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
                              {ledger.transaction_type
                                ?.replaceAll("_", " ")
                                .toLowerCase() || "-"}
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
