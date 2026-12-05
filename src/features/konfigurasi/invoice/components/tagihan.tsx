import InvoiceConfigurationCard from "./invoice-configuration-card";
import { INVOICE_CONFIGURATION_KEYS } from "../types/configuration";

const keys = [
  INVOICE_CONFIGURATION_KEYS.billingInformation,
  INVOICE_CONFIGURATION_KEYS.paymentProofRecipient,
];

export default function TagihanCard() {
  return (
    <InvoiceConfigurationCard
      keys={keys}
      title="Informasi Pembayaran Tagihan"
      label="Informasi pembayaran yang akan ditampilkan pada hasil cetak invoice."
      variant="blue"
    />
  );
}
