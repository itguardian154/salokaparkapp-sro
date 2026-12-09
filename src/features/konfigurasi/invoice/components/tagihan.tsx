import InvoiceConfigurationCard from "./invoice-configuration-card";
import { INVOICE_CONFIGURATION_KEYS } from "../types/configuration";

export default function TagihanCard() {
  return (
    <InvoiceConfigurationCard
      configurationKey={INVOICE_CONFIGURATION_KEYS.billingInformation}
      title="Informasi Pembayaran Tagihan"
      label="Informasi pembayaran yang akan ditampilkan pada hasil cetak invoice."
      variant="blue"
    />
  );
}
