import type {
    EventOrderServingAllocation,
    GenerateReservasiEventOrder,
} from "../types/reservasi";

export const IR_DEPARTMENT_ID = "DP005";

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

        const key = JSON.stringify([
            order.product_id,
            order.product_code ?? null,
            order.product_description ?? order.description,
            order.description,
            Number(order.unit_price ?? 0),
            order.status,
        ]);
        const savedIndex = indexByProduct.get(key);
        const savedAllocations = order.serving_locations?.length ? order.serving_locations : [{
            location_id: order.location_id ?? null,
            location_detail: order.location_detail ?? "",
            quantity: order.quantity ?? "",
            serving_type_id: order.serving_type_id ?? null,
        }];
        const allocations = getServingAllocations(savedAllocations, order.quantity);

        if (savedIndex === undefined) {
            indexByProduct.set(key, result.length);
            result.push({ ...order, serving_locations: allocations });
            continue;
        }

        const saved = result[savedIndex];
        result[savedIndex] = {
            ...saved,
            quantity: addQuantities(saved.quantity ?? 0, order.quantity ?? 0),
            total_price: addQuantities(saved.total_price ?? 0, order.total_price ?? 0),
            serving_locations: mergeServingAllocations([...(saved.serving_locations ?? []), ...allocations]),
            attachments: [...new Set([...(saved.attachments ?? []), ...(order.attachments ?? [])])],
        };
    }

    return result;
}
