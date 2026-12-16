import type { ReactNode } from "react";
import { hasValue } from "../utils/reservasi";
import { BookingTypeBadge } from "./reservasi-badges";

const invoiceFields = [
  ["customer_name", "Nama Pelanggan"],
  ["customer_address", "Alamat Pelanggan"],
  ["customer_city", "Kota Pelanggan"],
  ["customer_province", "Provinsi Pelanggan"],
  ["customer_phone", "WhatsApp Pelanggan"],
  ["customer_contact_person", "PIC Pelanggan"],
  ["partner_name", "Nama Group"],
  ["partner_association_name", "Asosiasi"],
  ["partner_city", "Kota Group"],
  ["partner_province", "Provinsi Group"],
  ["partner_phone", "WhatsApp Group"],
  ["partner_contact_person", "PIC Group"],
  ["partner_branch_name", "Nama Cabang"],
  ["partner_branch_city", "Kota Cabang"],
  ["partner_branch_province", "Provinsi Cabang"],
  ["partner_branch_phone", "WhatsApp Cabang"],
  ["partner_branch_contact_person", "PIC Cabang"],
  ["sales_person_name", "Nama Sales"],
] as const;

type InvoiceInfo = Partial<Record<
  (typeof invoiceFields)[number][0] | "invoice_number" | "invoice_date" | "booking_type" |
  "arrival_date" | "segment_name" | "segment_detail_name" | "sub_segment_detail_name" | "segment_option_name" | "notes",
  string | null
>>;

export function ReservasiInfoItem({ label, value }: { label: string; value: ReactNode }) {
  if (!hasValue(value)) return null;

  return (
    <div className="min-w-0 space-y-1">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <div className="wrap-break-word text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
        {value}
      </div>
    </div>
  );
}

const formatInvoiceDate = (date: string) => new Date(date).toLocaleDateString("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default function ReservasiInvoiceInfo({
  invoice,
  showArrivalDate = false,
  columns = 4,
  aside,
  children,
}: {
  invoice: InvoiceInfo;
  showArrivalDate?: boolean;
  columns?: 3 | 4;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const isEducation = invoice.segment_name?.toLowerCase() === "edukasi";

  return (
    <div className="rounded-xl bg-white p-5 dark:bg-slate-800/50">
      <div className={aside ? "grid gap-5 lg:grid-cols-4" : undefined}>
        <div className={aside ? "min-w-0 lg:col-span-3" : "min-w-0"}>
          <div className={`grid grid-cols-1 gap-5 md:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
            <ReservasiInfoItem label="Nomor Invoice" value={invoice.invoice_number} />
            {invoice.invoice_date?.trim() && (
              <ReservasiInfoItem label="Tanggal Invoice" value={formatInvoiceDate(invoice.invoice_date)} />
            )}
            {invoice.booking_type?.trim() && (
              <ReservasiInfoItem label="Jenis Pemesanan" value={<BookingTypeBadge bookingType={invoice.booking_type} />} />
            )}
            {invoiceFields.map(([field, label]) => (
              <ReservasiInfoItem key={field} label={label} value={invoice[field]} />
            ))}
            {showArrivalDate && invoice.arrival_date?.trim() && (
              <ReservasiInfoItem label="Tanggal Kedatangan" value={formatInvoiceDate(invoice.arrival_date)} />
            )}
            <ReservasiInfoItem label="Segmen" value={invoice.segment_name} />
            <ReservasiInfoItem label={isEducation ? "Jenis" : "Bidang Usaha"} value={invoice.segment_detail_name} />
            <ReservasiInfoItem label={isEducation ? "Jenjang" : "Jenis Usaha"} value={invoice.sub_segment_detail_name} />
            <ReservasiInfoItem label="Status" value={invoice.segment_option_name} />
            {children}
          </div>
          {invoice.notes?.trim() && (
            <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-700">
              <ReservasiInfoItem
                label="Deskripsi"
                value={<p className="text-sm italic leading-relaxed text-slate-600 dark:text-slate-300">"{invoice.notes}"</p>}
              />
            </div>
          )}
        </div>
        {aside}
      </div>
    </div>
  );
}
