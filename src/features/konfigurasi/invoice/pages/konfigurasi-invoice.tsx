import { FaTicket } from "react-icons/fa6";
import InvoiceConfigurationCard from "../components/invoice-configuration-card";
import PaymentTermsCard from "../components/pembayaran";
import { INVOICE_CONFIGURATION_KEYS } from "../types/configuration";

export default function KonfigurasiInvoicePage() {
  return (
    <div className="-mx-4 -mt-4 flex min-h-full flex-1 flex-col bg-slate-50/70 dark:bg-slate-950">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <FaTicket size={17} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-slate-800 dark:text-white">
              Konfigurasi Invoice
            </h1>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              Pengaturan informasi tagihan dan invoice
            </p>
          </div>
        </div>
      </header>

      <main className="min-h-0 w-full flex-1 space-y-4 overflow-y-auto p-3 md:space-y-5 md:p-4">
        {/* <TagihanCard /> */}
        <div className="hidden">
          <InvoiceConfigurationCard
            configurationKey={INVOICE_CONFIGURATION_KEYS.paymentProofRecipient}
            title="Informasi Bukti Transfer Dikirimkan ke"
            label="Nomor WhatsApp tujuan pengiriman bukti transfer."
            variant="blue"
          />
        </div>
        <PaymentTermsCard />
      </main>
    </div>
  );
}
