import type { InvoicePaymentRow } from "../types/invoice";

type PaymentAccountValue = string | {
  name?: string | null;
  type?: string | null;
  account_number?: string | null;
} | null;

type InvoicePaymentAccountFields = {
  payment_method?: PaymentAccountValue;
  account_holder_name?: PaymentAccountValue;
  from_bank?: PaymentAccountValue;
  to_bank?: PaymentAccountValue;
};

function formatBankAccount(account?: PaymentAccountValue): string {
  if (typeof account === "string") return account;
  return [account?.name, account?.account_number].filter(Boolean).join(" - ");
}

export function mapInvoicePaymentAccountFields({
  payment_method: method,
  account_holder_name: holder,
  from_bank: fromBank,
  to_bank: toBank,
}: InvoicePaymentAccountFields): Pick<InvoicePaymentRow, "paymentMethod" | "accountHolderName" | "fromBank" | "toBank"> {
  return {
    paymentMethod: typeof method === "string" ? method : (method?.type || method?.name || ""),
    accountHolderName: typeof holder === "string" ? holder : (holder?.name ?? ""),
    fromBank: formatBankAccount(fromBank),
    toBank: formatBankAccount(toBank),
  };
}
