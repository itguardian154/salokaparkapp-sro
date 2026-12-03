import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import type { KategoriProdukFlags } from "../types/kategori-produk";

const flags = [
  { name: "is_ticket", label: "Tiket" },
  { name: "is_food_beverage", label: "FNB" },
  { name: "is_retail_merchandise", label: "Retail & Merchandise" },
] as const;

type KategoriProdukFlagsFieldsProps = {
  value: KategoriProdukFlags;
  onChange: (name: keyof KategoriProdukFlags, checked: boolean) => void;
};

export function KategoriProdukFlagsFields({
  value,
  onChange,
}: KategoriProdukFlagsFieldsProps) {
  const id = useId();

  return (
    <fieldset className="space-y-3 mt-2">
      <legend className="text-sm font-medium">Jenis Kategori</legend>
      {flags.map(({ name, label }) => (
        <Field key={name} orientation="horizontal">
          <Checkbox
            id={`${id}-${name}`}
            name={name}
            checked={value[name]}
            onCheckedChange={(checked) => onChange(name, checked)}
          />
          <FieldLabel htmlFor={`${id}-${name}`}>{label}</FieldLabel>
        </Field>
      ))}
    </fieldset>
  );
}
