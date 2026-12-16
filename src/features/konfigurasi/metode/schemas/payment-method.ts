import { z } from "zod";

export const isTransfer = (type: string | null | undefined) =>
  type?.trim().toLowerCase() === "transfer";

export const paymentMethodSchema = z.object({
  name: z.string().trim().min(1, "Nama metode pembayaran wajib diisi."),
  type: z.string().trim().min(1, "Tipe metode pembayaran wajib diisi."),
  account_number: z.string().trim(),
  is_active: z.boolean(),
}).refine(({ type, account_number }) => !isTransfer(type) || Boolean(account_number), {
  path: ["account_number"],
  message: "Nomor rekening wajib diisi untuk transfer.",
}).transform(({ name, type, account_number, is_active }) => ({
  name,
  type,
  is_active,
  ...(isTransfer(type) ? { account_number } : {}),
}));

export type PaymentMethodFormValues = z.input<typeof paymentMethodSchema>;
