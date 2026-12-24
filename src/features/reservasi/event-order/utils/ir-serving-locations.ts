import { formatDateTime } from "@/lib/utils";
import type {
    EventOrderServingAllocation,
    GenerateReservasiEventOrder,
} from "../../types/reservasi";

export const IR_DEPARTMENT_ID = "DP005";

export type IrOrderLocationSource = {
    department_id: string | number;
    product_id?: number | null;
    serving_locations?: EventOrderServingAllocation[] | null;
    location_id?: number | null;
    location?: EventOrderServingAllocation["location"];
    serving_location?: string | null;
};

export function isIrMerchandiseOrder(order: IrOrderLocationSource) {
    return String(order.department_id) === IR_DEPARTMENT_ID && order.product_id != null &&
        !Array.isArray(order.serving_locations);
}

export function isSavedIrMerchandiseOrder(order: IrOrderLocationSource) {
    return String(order.department_id) === IR_DEPARTMENT_ID && order.product_id != null &&
        !(Array.isArray(order.serving_locations) && order.serving_locations.some((allocation) =>
            isValidServingId(allocation.location_id) || allocation.location?.name?.trim(),
        )) &&
        !isValidServingId(order.location_id ?? order.location?.id ?? null) &&
        !order.location?.name?.trim() && !order.serving_location?.trim();
}

export function formatIrServingTime(value: string | null | undefined): string {
    const time = value?.trim();
    if (!time) return "";
    if (/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)) return time.slice(0, 5);

    const formatted = formatDateTime(time, "HH:mm");
    return formatted === "-" ? "" : formatted;
}

export function formatIrQuantity(value: number | string | null | undefined, useGrouping = true): string {
    if (value == null || value === "") return "-";

    const quantity = Number(value);
    return Number.isFinite(quantity)
        ? quantity.toLocaleString("id-ID", { maximumFractionDigits: 0, useGrouping })
        : "-";
}

type IrPackageProduct = {
    product_id?: number | null;
    product_description?: string | null;
    unit_price: number | string | null;
};

export function findIrPackageItem<T extends IrPackageProduct>(order: IrPackageProduct, items: readonly T[]) {
    if (order.product_id == null) return undefined;

    const products = items.filter((item) => String(item.product_id) === String(order.product_id));
    const samePrice = products.filter((item) => Number(item.unit_price) === Number(order.unit_price));
    return samePrice.find((item) => item.product_description?.trim() === order.product_description?.trim()) ??
        samePrice[0] ?? products[0];
}

export function createServingAllocation(quantity: number | string = ""): EventOrderServingAllocation {
    return {
        location_id: null,
        location_detail: "",
        quantity,
        serving_type_id: null,
    };
}

export function isValidServingId(id: number | null) {
    return id != null && Number.isSafeInteger(id) && id > 0;
}

function addQuantities(first: number | string, second: number | string) {
    return Number(first) + Number(second);
}

export function mergeServingAllocations(allocations: EventOrderServingAllocation[]) {
    const byDestination = new Map<string, EventOrderServingAllocation>();

    for (const allocation of allocations) {
        const key = JSON.stringify([
            allocation.location_id,
            allocation.location_detail?.trim() ?? "",
            allocation.serving_type_id,
        ]);
        const existing = byDestination.get(key);
        byDestination.set(key, existing ? {
            ...existing,
            quantity: addQuantities(existing.quantity, allocation.quantity),
        } : allocation);
    }

    return [...byDestination.values()];
}

export function getServingAllocations(
    allocations: EventOrderServingAllocation[],
    quantity: number | string | null | undefined,
) {
    const merged = mergeServingAllocations(allocations);
    if (merged.length === 0) return [createServingAllocation(quantity ?? "")];
    if (merged.length === 1 && quantity != null) return [{ ...merged[0], quantity }];
    return merged;
}

export function mergeGeneratedIrOrders(orders: GenerateReservasiEventOrder[]) {
    const result: GenerateReservasiEventOrder[] = [];
    const indexByProduct = new Map<string, number>();

    for (const order of orders) {
        if (order.department_id !== IR_DEPARTMENT_ID || order.product_id == null) {
            result.push(order);
            continue;
        }

        const merchandise = isIrMerchandiseOrder(order);
        const key = JSON.stringify([
            order.product_id,
            merchandise,
            order.product_code ?? null,
            order.product_description ?? order.description,
            order.description,
            Number(order.unit_price ?? 0),
            merchandise ? "" : formatIrServingTime(order.serving_time),
            order.status,
        ]);
        const savedIndex = indexByProduct.get(key);
        const savedAllocations = order.serving_locations?.length ? order.serving_locations : [{
            location_id: order.location_id ?? null,
            location_detail: order.location_detail ?? "",
            quantity: order.quantity ?? "",
            serving_type_id: order.serving_type_id ?? null,
        }];
        const allocations = merchandise ? undefined : getServingAllocations(savedAllocations, order.quantity);

        if (savedIndex === undefined) {
            indexByProduct.set(key, result.length);
            result.push({
                ...order,
                serving_locations: allocations,
                ...(merchandise && { serving_time: null, location_id: null, location_detail: null, serving_type_id: null }),
            });
            continue;
        }

        const saved = result[savedIndex];
        result[savedIndex] = {
            ...saved,
            quantity: addQuantities(saved.quantity ?? 0, order.quantity ?? 0),
            total_price: addQuantities(saved.total_price ?? 0, order.total_price ?? 0),
            serving_locations: allocations && mergeServingAllocations([...(saved.serving_locations ?? []), ...allocations]),
            attachments: [...new Set([...(saved.attachments ?? []), ...(order.attachments ?? [])])],
        };
    }

    return result;
}
