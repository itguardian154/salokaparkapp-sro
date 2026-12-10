import { z } from "zod";

export const createAkunBankFormSchema = z.object({
  account_name: z.string().trim().min(1, "Nama pemilik wajib diisi"),
  account_number: z.string().trim().min(1, "Nomor rekening wajib diisi"),
  bank_name: z.string().trim().min(1, "Nama bank wajib diisi"),
  branch_name: z.string().trim().min(1, "Cabang wajib diisi"),
  is_active: z.boolean(),
});

export type CreateAkunBankFormValues = z.infer<typeof createAkunBankFormSchema>;
