import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import type { EventOrderLocation, EventOrderServingAllocation, FoodServingType } from "../types/reservasi";
import { createServingAllocation } from "../utils/ir-serving-locations";

type IrServingLocationsFieldsProps = {
    idPrefix?: string;
    allocations: EventOrderServingAllocation[];
    totalQuantity: number | string;
    locations: EventOrderLocation[];
    loading: boolean;
    servingTypes: FoodServingType[];
    loadingServingTypes: boolean;
    onChange: (allocations: EventOrderServingAllocation[]) => void;
};

export default function IrServingLocationsFields({
    idPrefix = "ir-serving",
    allocations,
    totalQuantity,
    locations,
    loading,
    servingTypes,
    loadingServingTypes,
    onChange,
}: IrServingLocationsFieldsProps) {
    const split = allocations.length > 1;

    function updateAllocation(index: number, changes: Partial<EventOrderServingAllocation>) {
        onChange(allocations.map((allocation, position) =>
            position === index ? { ...allocation, ...changes } : allocation,
        ));
    }

    function removeAllocation(index: number) {
        const remaining = allocations.filter((_, position) => position !== index);
        onChange(remaining.length === 1 ? [{ ...remaining[0], quantity: totalQuantity }] : remaining);
    }

    return (
        <div className="space-y-3 md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">Lokasi Penyajian</h4>
                <Button
                    type="button"
                    variant="primer"
                    size="lg"
                    onClick={() => onChange([...allocations, createServingAllocation()])}
                >
                    <Plus aria-hidden="true" />
                    Tambah Lokasi
                </Button>
            </div>
            {allocations.map((allocation, index) => {
                const selectedId = allocation.location_id;
                const savedLocation = allocation.location?.name;
                const knownLocation = locations.find((location) => location.id === selectedId);
                const servingTypeId = allocation.serving_type_id;
                const knownServingType = servingTypes.find((item) => item.id === servingTypeId);
                const servingTypeLabel = knownServingType?.name || allocation.serving_type?.name ||
                    (servingTypeId == null ? null : `Jenis #${servingTypeId}`);

                return (
                    <fieldset key={index} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
                        <legend className="sr-only">Lokasi penyajian {index + 1}</legend>
                        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                            <span className="text-sm font-semibold">Lokasi {index + 1}</span>
                            <Button
                                type="button"
                                variant="destructive"
                                size="lg"
                                disabled={!split}
                                aria-label={`Hapus lokasi ${index + 1}`}
                                onClick={() => removeAllocation(index)}
                            >
                                <Trash2 aria-hidden="true" />
                                Hapus Lokasi
                            </Button>
                        </div>
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-location-${index}`}>Tempat Penyajian</FieldLabel>
                            <Select
                                value={selectedId == null ? null : String(selectedId)}
                                required
                                onValueChange={(value) => {
                                    const location = locations.find((entry) => String(entry.id) === value);
                                    if (value === String(selectedId) && !location) return;
                                    updateAllocation(index, { location_id: location?.id ?? null, location });
                                }}
                            >
                                <SelectTrigger id={`${idPrefix}-location-${index}`}>
                                    <SelectValue>
                                        {knownLocation?.name || savedLocation || (selectedId == null
                                            ? (loading ? "Memuat lokasi..." : "Pilih tempat penyajian")
                                            : `Lokasi #${selectedId}`)}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {selectedId != null && !knownLocation && (
                                        <SelectItem value={String(selectedId)}>{savedLocation || `Lokasi #${selectedId}`}</SelectItem>
                                    )}
                                    {locations.map((location) => (
                                        <SelectItem key={location.id} value={String(location.id)}>{location.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-detail-${index}`}>Detail Lokasi</FieldLabel>
                            <Input
                                id={`${idPrefix}-detail-${index}`}
                                value={allocation.location_detail ?? ""}
                                onChange={(event) => updateAllocation(index, { location_detail: event.target.value })}
                            />
                        </Field>
                        {split && (
                            <Field>
                                <FieldLabel htmlFor={`${idPrefix}-quantity-${index}`}>Jumlah Pax di Lokasi</FieldLabel>
                                <Input
                                    id={`${idPrefix}-quantity-${index}`}
                                    type="number"
                                    min="0"
                                    max={totalQuantity}
                                    step="any"
                                    value={allocation.quantity}
                                    onChange={(event) => updateAllocation(index, { quantity: event.target.value })}
                                />
                            </Field>
                        )}
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-serving-type-${index}`}>Jenis Penyajian</FieldLabel>
                            <Select
                                value={servingTypeId == null ? null : String(servingTypeId)}
                                required
                                onValueChange={(value) => {
                                    const option = servingTypes.find((item) => String(item.id) === value);
                                    if (value === String(servingTypeId) && !option) return;
                                    updateAllocation(index, {
                                        serving_type_id: option?.id ?? null,
                                        serving_type: option,
                                    });
                                }}
                            >
                                <SelectTrigger id={`${idPrefix}-serving-type-${index}`} disabled={loadingServingTypes}>
                                    <SelectValue>
                                        {servingTypeLabel || (loadingServingTypes ? "Memuat jenis penyajian..." : "Pilih jenis penyajian")}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {servingTypeId != null && !knownServingType && (
                                        <SelectItem value={String(servingTypeId)}>{servingTypeLabel}</SelectItem>
                                    )}
                                    {servingTypes.map((item) => (
                                        <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                    </fieldset>
                );
            })}
        </div>
    );
}
