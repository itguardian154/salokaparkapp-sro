import { z } from "zod";
import type { KategoriProdukFlags } from "../types/kategori-produk";

export const defaultKategoriProdukFlags: KategoriProdukFlags = {
  is_ticket: false,
  is_food_beverage: false,
  is_retail_merchandise: false,
};

export const createKategoriProdukFormSchema = z.object({
  name: z.string().trim().min(1, "Kategori produk wajib diisi"),
  is_ticket: z.boolean(),
  is_food_beverage: z.boolean(),
  is_retail_merchandise: z.boolean(),
});

export type CreateKategoriProdukFormValues = z.infer<typeof createKategoriProdukFormSchema>;
