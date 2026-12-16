import { z } from "zod";
import type { ProdukBonusPayload } from "../types/master-produk";

export const emptyProdukBonus = {
  has_bonus: false,
  bonus_buy_qty: "",
  bonus_get_qty: "",
};

export type ProdukBonusFormValues = typeof emptyProdukBonus;

export function getProdukBonusPayload(
  isTicket: boolean,
  bonus: ProdukBonusFormValues,
): ProdukBonusPayload {
  if (!isTicket) return {};
  if (!bonus.has_bonus) return { has_bonus: false };

  return {
    has_bonus: true,
    bonus_buy_qty: Number(bonus.bonus_buy_qty),
    bonus_get_qty: Number(bonus.bonus_get_qty),
  };
}

export const createProdukFormSchema = z.object({
  name: z.string().trim().min(1, "Nama produk wajib diisi"),
  product_category_id: z.number().positive("Kategori produk wajib dipilih"),
  price: z.string().trim().min(1, "Harga wajib diisi"),
  typeDay: z.string().min(1, "Tipe hari wajib dipilih"),
  bonus_buy_qty: z
    .number({ invalid_type_error: "Jumlah tiket yang dibeli harus berupa angka." })
    .int("Jumlah tiket yang dibeli harus berupa bilangan bulat.")
    .positive("Jumlah tiket yang dibeli minimal 1.")
    .optional(),
  bonus_get_qty: z
    .number({ invalid_type_error: "Jumlah tiket bonus harus berupa angka." })
    .int("Jumlah tiket bonus harus berupa bilangan bulat.")
    .positive("Jumlah tiket bonus minimal 1.")
    .optional(),
  department_owners: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
      }),
    )
    .min(1, "Departemen terkait wajib dipilih"),
});

export type CreateProdukFormValues = z.infer<typeof createProdukFormSchema>;
