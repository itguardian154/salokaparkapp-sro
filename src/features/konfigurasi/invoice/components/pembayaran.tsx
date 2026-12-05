import InvoiceConfigurationCard from "./invoice-configuration-card";
import { INVOICE_CONFIGURATION_KEYS } from "../types/configuration";

const keys = [INVOICE_CONFIGURATION_KEYS.paymentTerms];

export default function PaymentTermsCard() {
  return (
    <InvoiceConfigurationCard
      keys={keys}
      title="Informasi Ketentuan Pembayaran"
      label="Masukkan ketentuan pembayaran yang akan ditampilkan pada invoice."
      variant="green"
    />
  );
}
