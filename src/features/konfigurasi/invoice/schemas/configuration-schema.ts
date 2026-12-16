import { onlyDigits } from "@/lib/utils";
import {
  INVOICE_CONFIGURATION_KEYS,
  type InvoiceConfigurationKey,
  type InvoiceConfigurationValues,
} from "../types/configuration";

export function validateInvoiceConfigurationValues(
  values: InvoiceConfigurationValues,
): Partial<Record<InvoiceConfigurationKey, string>> {
  const errors: Partial<Record<InvoiceConfigurationKey, string>> = {};

  // 1. Informasi Pembayaran Tagihan
  const billingInformation =
    values[INVOICE_CONFIGURATION_KEYS.billingInformation];

  if (billingInformation !== undefined && !billingInformation.trim()) {
    errors[INVOICE_CONFIGURATION_KEYS.billingInformation] =
      "Informasi Pembayaran Tagihan wajib diisi.";
  }

  // 2. Informasi Ketentuan Pembayaran
  const paymentTerms =
    values[INVOICE_CONFIGURATION_KEYS.paymentTerms];

  if (paymentTerms !== undefined && !paymentTerms.trim()) {
    errors[INVOICE_CONFIGURATION_KEYS.paymentTerms] =
      "Informasi Ketentuan Pembayaran wajib diisi.";
  }

  const recipient = values[INVOICE_CONFIGURATION_KEYS.paymentProofRecipient];
  if (recipient !== undefined && !recipient.trim()) {
    errors[INVOICE_CONFIGURATION_KEYS.paymentProofRecipient] =
      "Informasi Bukti Transfer Dikirimkan ke wajib diisi.";
  } else if (recipient !== undefined && recipient !== onlyDigits(recipient)) {
    errors[INVOICE_CONFIGURATION_KEYS.paymentProofRecipient] =
      "Nomor WhatsApp hanya boleh berisi angka.";
  }

  return errors;
}
