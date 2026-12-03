import { formatRupiah } from "@/lib/utils";
import type { IrOrderItem } from "../hooks/use-ir-order-items";
import type { IrPackageServing } from "../utils/ir-package-requests";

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
                    <article key={item.id} className="@container min-w-0 overflow-hidden rounded-lg border">
                        <h5 className="border-b bg-muted/40 px-3 py-2 text-sm font-semibold">
                            {isFood ? "Paket" : "Barang"} {index + 1}
                        </h5>
                        <div className={isFood ? "grid @xs:grid-cols-2" : undefined}>
                            <dl className="grid min-w-0 grid-cols-2 content-start gap-3 p-3 text-sm">
                                <div className="col-span-2">
                                    <dt className="text-xs text-muted-foreground">{isFood ? "Nama Paket" : "Nama Barang"}</dt>
                                    <dd className="wrap-break-word font-semibold">{item.product_name}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">{isFood ? "Jumlah Pax" : "Jumlah"}</dt>
                                    <dd>{formatRupiah(item.quantity, false)}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">Harga</dt>
                                    <dd>{formatRupiah(item.unit_price)}</dd>
                                </div>
                                {description && description !== item.product_name && (
                                    <div className="col-span-2">
                                        <dt className="text-xs text-muted-foreground">{isFood ? "Detail Menu" : "Detail Barang"}</dt>
                                        <dd className="whitespace-pre-wrap wrap-break-word">{description}</dd>
                                    </div>
                                )}
                            </dl>
                            {isFood && (
                                <dl className="min-w-0 space-y-3 border-t p-3 text-sm @xs:border-t-0 @xs:border-l">
                                    <div>
                                        <dt className="text-xs font-medium text-muted-foreground">Tempat Penyajian</dt>
                                        <dd className="mt-1.5">
                                            <ul className="space-y-2">
                                                {servingLocations.map((location, locationIndex) => (
                                                    <li key={locationIndex} className="space-y-0.5 rounded-md border bg-muted/30 px-2.5 py-2">
                                                        <p className="wrap-break-word font-medium">{location.name || "-"}</p>
                                                        {location.detail && <p className="whitespace-pre-wrap wrap-break-word text-xs text-muted-foreground">{location.detail}</p>}
                                                        {location.servingType && <p className="wrap-break-word text-xs text-muted-foreground">{location.servingType}</p>}
                                                        {servingLocations.length > 1 && <p className="text-xs text-muted-foreground">{formatRupiah(location.quantity, false)} pax</p>}
                                                    </li>
                                                ))}
                                            </ul>
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">Jam Penyajian</dt>
                                        <dd>{serving?.time || "-"}</dd>
                                    </div>
                                </dl>
                            )}
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
