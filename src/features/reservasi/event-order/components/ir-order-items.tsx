import { formatRupiah } from "@/lib/utils";
import type { IrOrderItem } from "../hooks/use-ir-order-items";
import type { IrPackageServing } from "../utils/ir-package-requests";
import { formatIrQuantity } from "../utils/ir-serving-locations";
import { EventOrderDescription } from "./event-order-description";

export type IrCardLocation = {
    name: string;
    detail?: string | null;
    servingType?: string | null;
    quantity?: number | string | null;
};

export type IrOrderCardItem = Omit<IrOrderItem, "quantity" | "unit_price"> & {
    quantity: number | string | null;
    unit_price: number | string | null;
    serving?: Partial<IrPackageServing>;
    locations?: IrCardLocation[];
};

type IrOrderItemCardsProps = {
    items: IrOrderCardItem[];
    kind: "food" | "merchandise";
};

export default function IrOrderItemCards({ items, kind }: IrOrderItemCardsProps) {
    const isFood = kind === "food";
    const cardColors = isFood
        ? "border-amber-200 bg-amber-50/60 dark:border-amber-800/60 dark:bg-amber-950/20"
        : "border-blue-200 bg-blue-50/60 dark:border-blue-800/60 dark:bg-blue-950/20";
    const headerColors = isFood
        ? "border-amber-200 bg-amber-100/80 text-amber-900 dark:border-amber-800/60 dark:bg-amber-900/40 dark:text-amber-100"
        : "border-blue-200 bg-blue-100/80 text-blue-900 dark:border-blue-800/60 dark:bg-blue-900/40 dark:text-blue-100";
    return (
        <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item, index) => {
                const { serving, locations } = item;
                const description = serving?.description || item.product_description;
                const servingLocations: IrCardLocation[] = locations?.length ? locations : [{
                    name: serving?.locationName ?? "",
                    detail: serving?.locationDetail,
                    servingType: serving?.servingType,
                }];
                return (
                    <article key={item.id} className={`min-w-0 overflow-hidden rounded-lg border ${cardColors}`}>
                        <h5 className={`border-b px-3 py-2 text-sm font-semibold wrap-anywhere ${headerColors}`}>
                            {isFood ? "Paket" : "Barang"} {index + 1} · {item.product_name}
                        </h5>
                        <div>
                            <dl className={`grid min-w-0 grid-cols-2 content-start gap-3 p-3 text-sm ${isFood ? "lg:grid-cols-3" : ""}`}>
                                <div>
                                    <dt className="text-xs text-muted-foreground">{isFood ? "Jumlah Pax" : "Jumlah"}</dt>
                                    <dd>{formatIrQuantity(item.quantity)}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">Harga</dt>
                                    <dd>{formatRupiah(item.unit_price)}</dd>
                                </div>
                                {isFood && (
                                    <div>
                                        <dt className="text-xs text-muted-foreground">Jam Penyajian</dt>
                                        <dd>{serving?.time || "-"}</dd>
                                    </div>
                                )}
                                {description && description !== item.product_name && (
                                    <div className="col-span-full">
                                        <dt className="text-xs text-muted-foreground">{isFood ? "Detail Menu" : "Detail Barang"}</dt>
                                        <dd><EventOrderDescription value={description} /></dd>
                                    </div>
                                )}
                            </dl>
                            {isFood && (
                                <section className="min-w-0 space-y-3 border-t border-amber-200 p-3 text-sm dark:border-amber-800/60">
                                    <h6 className="font-semibold">Lokasi Penyajian</h6>
                                    <ul className="space-y-2">
                                        {servingLocations.map((location, locationIndex) => {
                                            const quantity = servingLocations.length === 1
                                                ? item.quantity ?? location.quantity
                                                : location.quantity;

                                            return (
                                                <li key={locationIndex} className="rounded-md border border-amber-200 bg-white/70 p-2.5 dark:border-amber-800/60 dark:bg-slate-900/40">
                                                    <dl className="grid grid-cols-2 gap-2.5">
                                                        <div className="col-span-2">
                                                            <dt className="text-xs text-muted-foreground">Tempat Penyajian</dt>
                                                            <dd className="wrap-break-word font-medium">{location.name || "-"}</dd>
                                                        </div>
                                                        <div>
                                                            <dt className="text-xs text-muted-foreground">Jenis Penyajian</dt>
                                                            <dd className="wrap-break-word">{location.servingType || "-"}</dd>
                                                        </div>
                                                        <div>
                                                            <dt className="text-xs text-muted-foreground">Jumlah Pax</dt>
                                                            <dd>{formatIrQuantity(quantity)}</dd>
                                                        </div>
                                                        <div className="col-span-2">
                                                            <dt className="text-xs text-muted-foreground">Detail Lokasi</dt>
                                                            <dd className="whitespace-pre-wrap wrap-break-word">{location.detail || "-"}</dd>
                                                        </div>
                                                    </dl>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </section>
                            )}
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
