import { lazy, Suspense, useState } from "react";
import { FaFileInvoice } from "react-icons/fa6";
import DetailSection from "@/components/detail-page/detail-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useInvoiceConfigurations from "../hooks/use-invoice-configurations";
import { INVOICE_CONFIGURATION_KEYS, type InvoiceConfigurationKey } from "../types/configuration";
import { FaSave, FaUserEdit } from "react-icons/fa";

const InvoiceRichText = lazy(() => import("./invoice-rich-text"));

type InvoiceConfigurationCardProps = {
  keys: InvoiceConfigurationKey[];
  title: string;
  label: string;
  variant: "blue" | "green";
};

export default function InvoiceConfigurationCard({
  keys,
  title,
  label,
  variant,
}: InvoiceConfigurationCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const { values, update, load, loading, saving, error, fieldErrors, save, cancel } =
    useInvoiceConfigurations(keys);
  const [configurationKey] = keys;
  const value = values[configurationKey] ?? "";
  const recipientKey = INVOICE_CONFIGURATION_KEYS.paymentProofRecipient;
  const recipient = values[recipientKey];

  return (
    <DetailSection
      icon={FaFileInvoice}
      title={title}
      description={<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{label}</p>}
      variant={variant}
      action={!loading && !error && !isEditing ? (
        <Button variant="sekunder" size="lg" className="shrink-0" onClick={() => setIsEditing(true)}>
          <FaUserEdit className="size-4" aria-hidden="true" />
          
          <span className="text-xs"> Update</span>
        </Button>
      ) : undefined}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="space-y-3 p-4 md:p-5">
        {loading ? (
          <p role="status" className="text-sm text-slate-500">Memuat konfigurasi...</p>
        ) : error ? (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void load()}>Coba lagi</Button>
          </div>
        ) : (
          <>
            <Suspense fallback={<p role="status" className="text-sm text-slate-500">Memuat editor...</p>}>
              <InvoiceRichText
                key={isEditing ? "edit" : `view:${value}`}
                value={value}
                editable={isEditing}
                disabled={saving}
                label={label}
                onChange={(html) => update(configurationKey, html)}
              />
            </Suspense>
            {recipient !== undefined && (
              <div className="space-y-1.5">
                <label htmlFor="payment-proof-recipient" className="block text-sm font-medium">
                  Informasi Bukti Transfer Dikirimkan ke
                </label>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Nomor WhatsApp tujuan pengiriman bukti transfer.
                </p>
                <Input
                  id="payment-proof-recipient"
                  type="tel"
                  value={recipient}
                  readOnly={!isEditing}
                  disabled={saving}
                  onChange={(event) => update(recipientKey, event.target.value)}
                />
                {fieldErrors[recipientKey] && (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400">{fieldErrors[recipientKey]}</p>
                )}
              </div>
            )}
            {isEditing && (
              <div className="flex justify-end gap-2">
                <Button variant="destructive" disabled={saving} onClick={() => {
                  cancel();
                  setIsEditing(false);
                }}>
                  Batal
                </Button>
                <Button variant="primer" disabled={saving} onClick={async () => {
                  if (await save()) setIsEditing(false);
                }}>
                  <FaSave className="size-4" aria-hidden="true" />
                  {saving ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </DetailSection>
  );
}
