import type { DateRange } from "react-day-picker";
import { formatTanggal } from "@/lib/utils";
import type { ReportsRecord } from "../types/reports";

export function todayDateRange(): DateRange {
  const today = new Date();
  return { from: today, to: today };
}

export function getReportDate(date: Date | string | null | undefined) {
  return date ? formatTanggal(date, "YYYY-MM-DD") : "";
}

function formatLocation(province?: string | null, city?: string | null) {
  return [province, city].filter(Boolean).join(" / ") || "-";
}

export function getPartnerLocation(row: ReportsRecord) {
  return formatLocation(row.invoice?.partner_province, row.invoice?.partner_city);
}

export function getCustomerLocation(row: ReportsRecord) {
  return formatLocation(row.invoice?.customer_province, row.invoice?.customer_city);
}

export function getRemainingAmount(row: ReportsRecord) {
  return row.invoice?.remaining_amount ?? Number(row.total_amount) - Number(row.paid_amount);
}

