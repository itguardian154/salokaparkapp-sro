import FilterSearchable from "@/components/Filter/filter-searchable";
import { useEffect, useState } from "react";
import { getDepositSources } from "../service/deposit-service";
import type { DepositSourceRecord } from "../types/deposit";

type IdField = "deposit_id" | "sales_order_id";

type DepositSourceIdFilterProps = {
  field: IdField;
  label: string;
  sources: DepositSourceRecord[];
  value?: string;
  onChange: (value: string | undefined) => void;
};

export default function DepositSourceIdFilter({ field, label, sources, value, onChange }: DepositSourceIdFilterProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [lookup, setLookup] = useState<{ id: string; sources: DepositSourceRecord[]; failed?: boolean }>();
  const query = search.trim().replace(/^0+(?=\d)/, "");
  const lookupId = open && /^\d+$/.test(query) ? query : "";

  useEffect(() => {
    if (!lookupId) return;
    const controller = new AbortController();

    async function findSources() {
      try {
        const response = await getDepositSources(
          { page: 1, per_page: 25, [`filter[${field}]`]: lookupId },
          controller.signal,
        );
        if (!controller.signal.aborted) setLookup({ id: lookupId, sources: response.data });
      } catch {
        if (!controller.signal.aborted) setLookup({ id: lookupId, sources: [], failed: true });
      }
    }

    void findSources();
    return () => controller.abort();
  }, [field, lookupId]);

  const result = lookup?.id === lookupId ? lookup : undefined;
  const options = new Map<string, string>();
  for (const source of [...sources, ...(result?.sources ?? [])]) {
    const id = source[field];
    if (id == null || !String(id).includes(query)) continue;

    const number = field === "deposit_id" ? source.deposit_number : source.sales_order_number;
    options.set(String(id), number ? `${id} · ${number}` : String(id));
  }

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) {
      setSearch("");
      setLookup(undefined);
    }
  }

  let emptyText = `Ketik ${label} untuk mencari.`;
  if (lookupId) {
    emptyText = `Memuat ${label}...`;
    if (result) emptyText = result.failed ? `Gagal mencari ${label}.` : `${label} tidak ditemukan.`;
  }

  return (
    <FilterSearchable
      label={label}
      open={open}
      onOpenChange={changeOpen}
      search={search}
      onSearchChange={(next) => {
        if (open) setSearch(next);
      }}
      placeholder="Semua"
      selectedLabel={value}
      selectedKey={value}
      items={Array.from(options.entries())}
      getKey={([id]) => id}
      renderItem={([, optionLabel]) => optionLabel}
      emptyText={emptyText}
      onSelect={(item) => {
        onChange(item?.[0]);
        changeOpen(false);
      }}
    />
  );
}
