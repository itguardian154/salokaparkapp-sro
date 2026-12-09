import InvoiceConfigurationCard from "./invoice-configuration-card";
import { INVOICE_CONFIGURATION_KEYS } from "../types/configuration";

export default function PaymentTermsCard() {
  return (
    <InvoiceConfigurationCard
      configurationKey={INVOICE_CONFIGURATION_KEYS.paymentTerms}
      title="Informasi Ketentuan Pembayaran"
      label="Masukkan ketentuan pembayaran yang akan ditampilkan pada invoice."
      variant="green"
    />
  );
}
