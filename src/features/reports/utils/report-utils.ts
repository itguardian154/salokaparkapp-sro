import type { DateRange } from "react-day-picker";
import { formatTanggal } from "@/lib/utils";
import type { ReportFilters, ReportsRecord } from "../types/reports";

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

export function filterReportRows(rows: ReportsRecord[], filters: ReportFilters) {
  const search = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.segment_id && String(row.segment_id) !== filters.segment_id) return false;
    if (filters.partner_id && String(row.partner_id) !== filters.partner_id) return false;
    if (filters.sales_person_id && String(row.sales_person_id) !== filters.sales_person_id) return false;
    if (filters.customer_id && String(row.customer_id) !== filters.customer_id) return false;
    const invoiceDate = getReportDate(row.invoice?.invoice_date);
    if (filters.invoice_date_from && (!invoiceDate || invoiceDate < filters.invoice_date_from)) return false;
    if (filters.invoice_date_to && (!invoiceDate || invoiceDate > filters.invoice_date_to)) return false;
    return !search || [
      row.invoice_number, row.sales_order_number, row.customer_name,
      row.partner_name, row.sales_person_name, row.segment_name,
    ].some((value) => value?.toLowerCase().includes(search));
  });
}
