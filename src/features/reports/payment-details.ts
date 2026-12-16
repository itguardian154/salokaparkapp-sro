import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ReportPayment } from "./types/reports";

export const paymentFields = [
  ["payment_date", "Tanggal"],
  ["amount", "Nominal"],
  ["bank_name", "Bank"],
  ["account_number", "Nomor Rekening"],
  ["payment_method", "Tipe"],
  ["payment_type", "Keterangan"],
  ["pic_name", "PIC"],
] as const satisfies readonly (readonly [keyof ReportPayment, string])[];

export function formatPaymentField(
  payment: ReportPayment,
  field: keyof ReportPayment,
) {
  const value = payment[field];
  if (value == null || value === "") return "-";
  if (field === "payment_date") return formatTanggal(value);
  if (field === "amount") return formatRupiah(value);
  return value;
}
