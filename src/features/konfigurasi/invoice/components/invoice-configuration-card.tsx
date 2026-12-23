import { lazy, Suspense, useState } from "react";
import { FaFileInvoice } from "react-icons/fa6";
import DetailSection from "@/components/detail-page/detail-section";
import { Button } from "@/components/ui/button";
import { onlyDigits } from "@/lib/utils";
import useInvoiceConfigurations from "../hooks/use-invoice-configurations";
import { INVOICE_CONFIGURATION_KEYS, type InvoiceConfigurationKey } from "../types/configuration";
import { FaSave, FaUserEdit } from "react-icons/fa";
import { hasPermission } from "@/features/auth/utils/auth-storage";

const RichTextEditor = lazy(() => import("@/components/rich-text-editor"));

type InvoiceConfigurationCardProps = {
  configurationKey: InvoiceConfigurationKey;
  title: string;
  label: string;
  variant: "blue" | "green";
};

export default function InvoiceConfigurationCard({
  configurationKey,
  title,
  label,
  variant,
}: InvoiceConfigurationCardProps) {
  const [editing, setEditing] = useState(false);
  const { values, update, load, loading, saving, error, fieldErrors, save, cancel, hasConfiguration } =
    useInvoiceConfigurations(configurationKey);
  const value = values[configurationKey] ?? "";
  const isRecipient = configurationKey === INVOICE_CONFIGURATION_KEYS.paymentProofRecipient;
  const canSaveConfiguration = hasPermission(hasConfiguration ? "configuration.update" : "configuration.create");
  const isEditing = canSaveConfiguration && (editing || (!isRecipient && !hasConfiguration));

  return (
    <DetailSection
      icon={FaFileInvoice}
      title={title}
      description={<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{label}</p>}
      variant={variant}
      action={canSaveConfiguration && !loading && !error && !isEditing ? (
        <Button variant="sekunder" size="lg" className="shrink-0 hidden lg:flex" onClick={() => setEditing(true)}>
          <FaUserEdit className="size-4" aria-hidden="true" />
          
          <span className="text-xs">Update</span>
        </Button>
      ) : undefined}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
       
      <div className="space-y-3 p-4 md:p-5">
        {canSaveConfiguration && !loading && !error && !isEditing && (
          <Button variant="sekunder" size="lg" className="w-full shrink-0 lg:hidden" onClick={() => setEditing(true)}>
            <FaUserEdit className="size-4" aria-hidden="true" />
            <span className="text-xs">Update</span>
          </Button>
        )}
        {loading ? (
          <p role="status" className="text-sm text-slate-500">Memuat konfigurasi...</p>
        ) : error ? (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void load()}>Coba lagi</Button>
          </div>
        ) : (
          <>
            {isRecipient ? (
              <label className="block min-h-24 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 transition-all duration-200 focus-within:border-primer-40 focus-within:ring-4 focus-within:ring-primer-40/10 has-[:read-only:enabled]:bg-slate-50 has-disabled:cursor-not-allowed has-disabled:bg-slate-50 has-disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:has-[:read-only:enabled]:bg-slate-950 dark:has-disabled:bg-slate-950 dark:has-disabled:text-slate-500">
                <input
                  aria-label={title}
                  type="tel"
                  inputMode="numeric"
                  value={value}
                  className="block w-full bg-transparent leading-relaxed outline-none disabled:cursor-not-allowed"
                  readOnly={!isEditing}
                  disabled={saving || !isEditing}
                  onChange={(event) => {
                    const input = event.currentTarget;
                    const { value, selectionStart } = input;
                    const digits = onlyDigits(value);

                    if (digits !== value) {
                      const caret = onlyDigits(value.slice(15, selectionStart ?? value.length)).length;
                      input.value = digits;
                      input.setSelectionRange(caret, caret);
                    }

                    update(configurationKey, digits);
                  }}
                />
              </label>
            ) : (
              <Suspense fallback={<p role="status" className="text-sm text-slate-500">Memuat editor...</p>}>
                <RichTextEditor
                  key={isEditing ? "edit" : `view:${value}`}
                  value={value}
                  editable={isEditing}
                  disabled={saving}
                  label={label}
                  onChange={(html) => update(configurationKey, html)}
                />
              </Suspense>
            )}
            {fieldErrors[configurationKey] && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">{fieldErrors[configurationKey]}</p>
            )}
            {isEditing && (
              <div className="flex justify-end gap-2">
                {hasConfiguration && (
                  <Button variant="destructive" disabled={saving} onClick={() => {
                    cancel();
                    setEditing(false);
                  }}>
                    Batal
                  </Button>
                )}
                <Button variant="primer" disabled={saving} onClick={async () => {
                  if (await save()) setEditing(false);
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
