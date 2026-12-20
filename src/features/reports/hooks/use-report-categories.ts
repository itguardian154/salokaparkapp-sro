import { useEffect, useState } from "react";
import { getMasterKategoriProduk } from "@/features/master/kategori-produk/service/master-kategori-service";

export function useReportCategories() {
  const [categories, setCategories] = useState<Record<number, string>>({});

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const first = await getMasterKategoriProduk({ page: 1, per_page: 100 }, controller.signal);
        const records = [...first.data];
        for (let page = 2; page <= first.meta.last_page; page += 1) {
          const next = await getMasterKategoriProduk({ page, per_page: 100 }, controller.signal);
          records.push(...next.data);
        }
        if (!controller.signal.aborted) {
          setCategories(Object.fromEntries(records.map(({ id, name }) => [id, name])));
        }
      } catch {
        // Report rows remain usable with category IDs if the master API is unavailable.
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  return categories;
}
