import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import type { EventOrderLocation, EventOrderServingAllocation, FoodServingType } from "../../types/reservasi";
import { createServingAllocation, formatIrQuantity } from "../utils/ir-serving-locations";

type IrServingLocationsFieldsProps = {
    idPrefix?: string;
    allocations: EventOrderServingAllocation[];
    totalQuantity: number | string;
    locations: EventOrderLocation[];
    locationPlaceholder: string;
    locationDisabled: boolean;
    servingTypes: FoodServingType[];
    loadingServingTypes: boolean;
    locationsOnly?: boolean;
    saving?: boolean;
    allowEmptyLocation?: boolean;
    onChange: (allocations: EventOrderServingAllocation[]) => void;
};

export default function IrServingLocationsFields({
    idPrefix = "ir-serving",
    allocations,
    totalQuantity,
    locations,
    locationPlaceholder,
    locationDisabled,
    servingTypes,
    loadingServingTypes,
    locationsOnly = false,
    saving = false,
    allowEmptyLocation = false,
    onChange,
}: IrServingLocationsFieldsProps) {
    const split = allocations.length > 1;
    const packageQuantity = Number(totalQuantity);
    const parentLimit = Number.isFinite(packageQuantity) ? Math.max(0, Math.floor(packageQuantity)) : 0;
    const allocatedQuantity = allocations.reduce((sum, allocation) =>
        sum + Math.max(0, Number(allocation.quantity) || 0), 0);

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
        <div className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">Lokasi Penyajian</h4>
                <Button
                    type="button"
                    variant="primer"
                    size="lg"
                    disabled={locationsOnly}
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
                const quantity = !split && totalQuantity !== "" ? totalQuantity : allocation.quantity;
                const otherQuantity = allocatedQuantity - Math.max(0, Number(allocation.quantity) || 0);
                const maxQuantity = Math.max(0, Math.floor(parentLimit - otherQuantity));
                const servingTypeId = allocation.serving_type_id;
                const knownServingType = servingTypes.find((item) => item.id === servingTypeId);
                const servingTypeLabel = knownServingType?.name || allocation.serving_type?.name ||
                    (servingTypeId == null ? null : `Jenis #${servingTypeId}`);

                return (
                    <fieldset key={index} className="grid min-w-0 gap-3 rounded-lg border p-3 sm:grid-cols-2">
                        <legend className="sr-only">Lokasi penyajian {index + 1}</legend>
                        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                            <span className="text-sm font-semibold">Lokasi {index + 1}</span>
                            <Button
                                type="button"
                                variant="destructive"
                                size="lg"
                                disabled={locationsOnly || !split}
                                aria-label={`Hapus lokasi ${index + 1}`}
                                onClick={() => removeAllocation(index)}
                            >
                                <Trash2 aria-hidden="true" />
                           
                            </Button>
                        </div>
                        <Field className="min-w-0">
                            <FieldLabel htmlFor={`${idPrefix}-location-${index}`}>Tempat Penyajian</FieldLabel>
                            <Select
                                value={selectedId == null ? (allowEmptyLocation ? "none" : null) : String(selectedId)}
                                disabled={locationDisabled || saving}
                                required={!allowEmptyLocation}
                                onValueChange={(value) => {
                                    const location = locations.find((entry) => String(entry.id) === value);
                                    if (value === String(selectedId) && !location) return;
                                    updateAllocation(index, { location_id: location?.id ?? null, location });
                                }}
                            >
                                <SelectTrigger id={`${idPrefix}-location-${index}`}>
                                    <SelectValue className="min-w-0">
                                        <span className="truncate">
                                            {knownLocation?.name || savedLocation ||
                                                (selectedId == null ? locationPlaceholder : `Lokasi #${selectedId}`)}
                                        </span>
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent align="start" alignItemWithTrigger={false}>
                                    {allowEmptyLocation && <SelectItem value="none">Tanpa lokasi</SelectItem>}
                                    {selectedId != null && !knownLocation && (
                                        <SelectItem value={String(selectedId)}>
                                            <span className="whitespace-normal wrap-anywhere">{savedLocation || `Lokasi #${selectedId}`}</span>
                                        </SelectItem>
                                    )}
                                    {locations.map((location) => (
                                        <SelectItem key={location.id} value={String(location.id)}>
                                            <span className="whitespace-normal wrap-anywhere">{location.name}</span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-detail-${index}`}>Detail Lokasi</FieldLabel>
                            <Input
                                id={`${idPrefix}-detail-${index}`}
                                value={allocation.location_detail ?? ""}
                                maxLength={locationsOnly ? 255 : undefined}
                                disabled={saving}
                                onChange={(event) => updateAllocation(index, { location_detail: event.target.value })}
                            />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-quantity-${index}`}>Jumlah Pax di Lokasi</FieldLabel>
                            <Input
                                id={`${idPrefix}-quantity-${index}`}
                                type="text"
                                inputMode="numeric"
                                value={quantity === "" ? "" : formatIrQuantity(quantity, false)}
                                disabled={locationsOnly || !split}
                                onChange={(event) => {
                                    const value = event.currentTarget.value;
                                    if (/^\d*$/.test(value) && Number.isSafeInteger(Number(value))) {
                                        updateAllocation(index, {
                                            quantity: value === "" ? "" : String(Math.min(Number(value), maxQuantity)),
                                        });
                                    }
                                }}
                            />
                            {split && !locationsOnly && <FieldDescription>Maksimal {formatIrQuantity(maxQuantity)} pax.</FieldDescription>}
                        </Field>
                        <Field>
                            <FieldLabel htmlFor={`${idPrefix}-serving-type-${index}`}>Jenis Penyajian</FieldLabel>
                            <Select
                                value={servingTypeId == null ? null : String(servingTypeId)}
                                disabled={locationsOnly}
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
                                <SelectContent align="start" alignItemWithTrigger={false}>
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
