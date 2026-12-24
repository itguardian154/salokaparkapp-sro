import { useMemo } from "react";
import { findIrPackageItem, IR_DEPARTMENT_ID, isIrMerchandiseOrder, type IrOrderLocationSource } from "../utils/ir-serving-locations";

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

type IrOrderSource = IrOrderLocationSource & {
    id?: number | string;
    product_code?: string | null;
    product_description?: string | null;
    quantity?: number | string | null;
    unit_price?: number | string | null;
};

export function groupIrOrderItems(
    items: IrOrderItem[] | undefined,
    orders: readonly IrOrderSource[],
    isMerchandise = isIrMerchandiseOrder,
): IrOrderItems {
    const groups: IrOrderItems = { all: items ?? [], food: [], merchandise: [] };
    orders.forEach((order, index) => {
        if (String(order.department_id) !== IR_DEPARTMENT_ID || order.product_id == null) return;

        const invoiceItem = findIrPackageItem({ ...order, unit_price: order.unit_price ?? null }, groups.all);
        const merchandise = isMerchandise(order);
        const item: IrOrderItem = {
            ...invoiceItem,
            id: merchandise ? order.id ?? `ir-${index}` : invoiceItem?.id ?? order.id ?? `ir-${index}`,
            product_id: order.product_id,
            product_name: invoiceItem?.product_name?.trim() || order.product_description?.trim() ||
                order.product_code?.trim() || `Produk #${order.product_id}`,
            product_description: order.product_description ?? invoiceItem?.product_description ?? null,
            quantity: order.quantity ?? invoiceItem?.quantity ?? "",
            unit_price: order.unit_price ?? invoiceItem?.unit_price ?? "",
        };

        if (merchandise) groups.merchandise.push(item);
        else groups.food.push(item);
    });
    return groups;
}

export const useIrOrderItems = (
    items: IrOrderItem[] | undefined,
    orders: readonly IrOrderSource[],
    isMerchandise = isIrMerchandiseOrder,
) => {
    return useMemo(() => groupIrOrderItems(items, orders, isMerchandise), [items, orders, isMerchandise]);
};
