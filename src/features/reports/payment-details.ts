import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ReportPayment } from "./types/reports";

export const paymentFields = [
  ["payment_date", "Tanggal"],
  ["amount", "Nominal"],
  ["from_bank", "Bank"],
  ["account_number", "Nomor Rekening"],
  ["payment_method", "Tipe"],
  ["notes", "Keterangan"],
  ["account_holder_name", "PIC"],
] as const;

type PaymentField = (typeof paymentFields)[number][0];

export function formatPaymentField(payment: ReportPayment, field: PaymentField) {
  switch (field) {
    case "payment_date":
      return formatTanggal(payment.payment_date);
    case "amount":
      return formatRupiah(payment.amount);
    case "from_bank":
      return payment.from_bank || payment.payment_method?.name || "-";
    case "account_number":
      return payment.payment_method?.account_number || "-";
    case "payment_method":
      return payment.payment_method?.type == "cash" ? "Tunai" : "-";
    default:
      return payment[field] || "-";
  }
}
