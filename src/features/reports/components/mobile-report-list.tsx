import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import { formatPaymentField, paymentFields } from "../payment-details";
import { getReportBodyCellClassName } from "../report-colors";
import type { ReportsRecord } from "../types/reports";
import { getCustomerLocation, getPartnerLocation, getRemainingAmount } from "../utils/report-utils";
import ProductDetails from "./product-details";

function ReportFields({ fields }: { fields: ReadonlyArray<readonly [string, ReactNode]> }) {
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
          <dd className="mt-0.5 font-medium wrap-break-word">{value ?? "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReportSection({ title, groupId, children }: {
  title: string;
  groupId?: string;
  children: ReactNode;
}) {
  return (
    <details className="group border-t border-slate-100 dark:border-slate-700">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-4 shrink-0 text-slate-500 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className={groupId ? `px-4 py-3 ${getReportBodyCellClassName(groupId)}` : "px-4 pb-3"}>
        {children}
      </div>
    </details>
  );
}

function MobileReportCard({ report, categories }: { report: ReportsRecord; categories: Record<number, string> }) {
  const status = report.payment_status;
  const payments = report.invoice?.payments ?? [];

  return (
    <article className="rounded-xl border border-slate-200 bg-white text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="min-w-0 font-mono text-sm font-semibold wrap-break-word text-blue-700 dark:text-blue-400">
            {report.invoice_number ?? report.invoice?.invoice_number ?? "-"}
          </h2>
          {status && (
            <Badge variant={status === "paid" ? "success" : status === "partially_paid" ? "amber" : "muted"}>
              {status === "paid" ? "Lunas" : status === "partially_paid" ? "Dibayar sebagian" : status === "unpaid" ? "Belum dibayar" : status}
            </Badge>
          )}
        </div>
        <ReportFields fields={[
          ["Tanggal Invoice", formatTanggal(report.invoice?.invoice_date)],
          ["Tanggal Kedatangan", formatTanggal(report.arrival_date)],
          ["Sales", report.sales_person_name],
          ["Segmen", report.segment_name],
        ]} />
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/50">
          <ReportFields fields={[
            ["Total Invoice", formatRupiah(report.invoice?.total_amount ?? report.total_amount)],
            ["Sudah Bayar", formatRupiah(report.invoice?.paid_amount ?? report.paid_amount)],
            ["Sisa Bayar", formatRupiah(getRemainingAmount(report))],
          ]} />
        </div>
      </div>

      <ReportSection title="Travel" groupId="travel">
        <ReportFields fields={[
          ["Nama Travel", report.partner_name],
          ["Provinsi/Kota", getPartnerLocation(report)],
        ]} />
      </ReportSection>
      <ReportSection title="Group" groupId="customer">
        <ReportFields fields={[
          ["Nama Group", report.customer_name],
          ["Segmen", report.segment_name],
          ["Provinsi/Kota", getCustomerLocation(report)],
          ["Nama PIC", report.invoice?.customer_contact_person],
          ["Kontak Pelanggan", report.invoice?.customer_phone],
        ]} />
      </ReportSection>
      <ReportSection title="Detail Pesanan">
        <ProductDetails report={report} categories={categories} />
      </ReportSection>
      <ReportSection title="Detail Pembayaran" groupId="payment_details">
        {payments.length ? (
          <ol className="grid gap-2">
            {payments.map((payment) => (
              <li key={payment.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                <ReportFields fields={paymentFields.map(([field, label]) => [
                  label,
                  formatPaymentField(payment, field),
                ])} />
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">Belum ada detail pembayaran.</p>
        )}
      </ReportSection>
    </article>
  );
}

export default function MobileReportList({ reports, categories }: { reports: ReportsRecord[]; categories: Record<number, string> }) {
  if (reports.length === 0) {
    return <p className="px-2 py-8 text-center text-sm text-slate-500">Belum ada data invoice.</p>;
  }

  return (
    <ul className="space-y-3">
      {reports.map((report) => (
        <li key={report.id}><MobileReportCard report={report} categories={categories} /></li>
      ))}
    </ul>
  );
}
