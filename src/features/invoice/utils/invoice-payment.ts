import type { InvoicePayment, InvoicePaymentRow } from "../types/invoice";

function formatBankAccount(account: InvoicePayment["from_bank"]): string {
  if (typeof account === "string") return account;
  return [account?.name, account?.account_number].filter(Boolean).join(" - ");
}

export function mapInvoicePaymentAccountFields({
  payment_method: method,
  account_holder_name: holder,
  from_bank: fromBank,
  to_bank: toBank,
}: InvoicePayment): Pick<InvoicePaymentRow, "paymentMethod" | "accountHolderName" | "fromBank" | "toBank"> {
  return {
    paymentMethod: typeof method === "string" ? method : (method?.type || method?.name || ""),
    accountHolderName: typeof holder === "string" ? holder : (holder?.name ?? ""),
    fromBank: formatBankAccount(fromBank),
    toBank: formatBankAccount(toBank),
  };
}
