import { useEffect, useMemo, useState } from "react";
import { getMasterKategoriProduk } from "@/features/master/kategori-produk/service/master-kategori-service";
import type { KategoriProdukRecord } from "@/features/master/kategori-produk/types/kategori-produk";

export type IrOrderItem = {
    id: number | string;
    invoice_item_id?: number | null;
    product_id?: number | null;
    category_id?: number | null;
    product_name: string;
    product_description: string | null;
    quantity: number | string;
    unit_price: number | string;
};

export type IrOrderItems = { all: IrOrderItem[]; food: IrOrderItem[]; merchandise: IrOrderItem[] };

export const useIrOrderItems = (items: IrOrderItem[] | undefined, enabled: boolean) => {
    const [categories, setCategories] = useState<KategoriProdukRecord[]>([]);

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();

        const loadCategories = async () => {
            try {
                const records: KategoriProdukRecord[] = [];
                let lastPage = 1;
                for (let page = 1; page <= lastPage; page += 1) {
                    const response = await getMasterKategoriProduk({ page, per_page: 25 }, controller.signal);
                    records.push(...response.data);
                    lastPage = response.meta?.last_page ?? 1;
                }
                if (!controller.signal.aborted) setCategories(records);
            } catch {
                // The Event Order stays usable while category data is unavailable.
            }
        };

        void loadCategories();
        return () => controller.abort();
    }, [enabled]);

    return useMemo(() => {
        const groups: IrOrderItems = { all: items ?? [], food: [], merchandise: [] };
        const byId = new Map(categories.map((category) => [Number(category.id), category]));
        for (const item of groups.all) {
            const category = byId.get(Number(item.category_id));
            if (category?.is_food_beverage) groups.food.push(item);
            if (category?.is_retail_merchandise) groups.merchandise.push(item);
        }
        return groups;
    }, [categories, items]);
};
