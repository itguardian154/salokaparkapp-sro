import type { InvoiceDetailPayment, InvoicePaymentRow } from "../types/invoice";

export function mapInvoicePaymentMethod(
  method: InvoiceDetailPayment["payment_method"],
): Pick<InvoicePaymentRow, "paymentMethod" | "paymentMethodDetails"> {
  if (typeof method === "string" || method == null) {
    return { paymentMethod: method ?? "" };
  }

  const isNamedTransfer = method.type === "other" && /^transfer\b/i.test(method.name.trim());
  return {
    paymentMethod: isNamedTransfer ? "transfer" : method.type,
    paymentMethodDetails: method,
  };
}
