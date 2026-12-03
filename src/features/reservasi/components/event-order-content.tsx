import type { IrOrderItems } from "../hooks/use-ir-order-items";
import { readIrPackageRequests, type IrPackageServing } from "../utils/ir-package-requests";
import IrOrderItemCards, { type IrOrderCardItem } from "./ir-order-items";
import { useEffect, useMemo, type ReactNode } from "react";
import { Building2, Paperclip, ExternalLink } from "lucide-react";
import { FaPen } from "react-icons/fa6";
import { Button } from "@/components/ui/button";
import API_URLS from "@/config/env";
import {
    formatRupiah,
    formatTanggal,
    formatDateTime,
} from "@/lib/utils";
import type { EventOrderLocation, EventOrderPackageRequest, EventOrderRefund, EventOrderServingAllocation } from "../types/reservasi";
import { isEventOrderRefundEnabled, readEventOrderDescriptions } from "../utils/reservasi";
import { IR_DEPARTMENT_ID } from "../utils/ir-serving-locations";

type ShoppingVoucherView = {
    name: string;
    quantity: string | number;
    pecahan: string | number;
};

// Bentuk attachment dari response GET Detail Reservasi.
type EventOrderApiAttachment = {
    id: number;
    name: string;
    mime_type: string;
    size: number;
    url: string;
};

export type EventOrderDisplayData = EventOrderRefund & {
    id?: number | string;
    department_id: string | number;
    department_name: string | null;
    description: string | null;
    product_id?: number | null;
    product_code?: string | null;
    product_description: string | null;
    quantity: number | string | null;
    unit_price: number | string | null;
    serving_type: string | null;
    serving_time: string | null;
    serving_location: string | null;
    serving_locations?: EventOrderServingAllocation[] | null;
    location?: EventOrderLocation | null;
    location_detail?: string | null;
    location_id?: number | null;
    packageRequests?: EventOrderPackageRequest[];
    ticket_print_date: string | null;
    meal_voucher: number | null;
    voucher_tour_leader: number | null;
    shopping_voucher: ShoppingVoucherView[] | null;
    attachments?: (
        | string
        | File
        | EventOrderApiAttachment
    )[] | null;
    attachmentFiles?: File[];
};

type EventOrderContentProps = {
    item: EventOrderDisplayData;
    irItems?: IrOrderItems;
    irOrders?: EventOrderDisplayData[];
    onEdit?: () => void;
    status?: {
        label: string;
        positive: boolean;
    };
};

const hasValue = (value: unknown) =>
    value !== null &&
    value !== undefined &&
    String(value).trim() !== "";

const formatJam = (value: string | null | undefined): string => {
    if (!value?.trim()) return "-";

    const time = value.trim();

    if (/^\d{2}:\d{2}(:\d{2})?$/.test(time)) {
        if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)) {
            return "-";
        }

        return formatDateTime(`2000-01-01T${time}`, "HH:mm");
    }

    return formatDateTime(time, "HH:mm");
};

const getIrPackageServing = (order: EventOrderDisplayData, items: IrOrderItems["food"]) => {
    const { requests, remainingDescription } = readIrPackageRequests(order.description, items);
    const primary = order.product_id == null && items.length === 1 ? items[0] : items.find((item) =>
        item.product_id != null && item.product_id === order.product_id && Number(item.quantity) === Number(order.quantity) &&
        Number(item.unit_price) === Number(order.unit_price),
    ) ?? items.find((item) => item.product_id != null && item.product_id === order.product_id);
    const servingByItem = new Map<string | number, IrPackageServing>();

    for (const item of items) {
        const draft = order.packageRequests?.find((request) => String(request.id) === String(item.invoice_item_id ?? item.id));
        const saved = requests.get(item.id);
        const serving = draft ?? (item === primary ? {
            time: order.serving_time ?? saved?.time ?? "",
            servingType: order.serving_type ?? saved?.servingType ?? "",
            locationName: order.location?.name || order.serving_location ||
                (order.location_id === null ? "" : saved?.locationName ?? ""),
            locationDetail: order.location_detail,
            description: saved?.description || order.product_description || "",
        } : saved);
        if (serving) servingByItem.set(item.id, { ...serving, time: formatJam(serving.time) });
    }

    return { servingByItem, description: remainingDescription };
};

function buildIrPackageCards(orders: EventOrderDisplayData[], irItems?: IrOrderItems) {
    const foodItems = irItems?.food ?? [];
    const merchandise = irItems?.merchandise ?? [];
    const cards = new Map<string, IrOrderCardItem>();
    const legacyServing = new Map<string | number, IrPackageServing>();
    const requestDescriptions = new Set<string>();

    orders.forEach((order, index) => {
        const allocations = order.serving_locations;
        const legacy = allocations?.length ? undefined : getIrPackageServing(order, foodItems);
        const requestDescription = legacy?.description ?? order.description;
        if (requestDescription?.trim()) requestDescriptions.add(requestDescription);
        legacy?.servingByItem.forEach((serving, id) => legacyServing.set(id, serving));

        const invoiceProduct = order.product_id == null ? undefined : foodItems.find((food) =>
            food.product_id === order.product_id && Number(food.unit_price) === Number(order.unit_price),
        ) ?? foodItems.find((food) => food.product_id === order.product_id);
        if (order.product_id != null && !invoiceProduct &&
            merchandise.some((item) => item.product_id === order.product_id)) return;
        const hasServingDetails = order.product_description || order.location_id || order.location?.name ||
            order.serving_location || order.serving_type || order.serving_time || order.location_detail;
        if (order.product_id == null && !allocations?.length && (foodItems.length || !hasServingDetails)) return;

        const serving = invoiceProduct ? legacy?.servingByItem.get(invoiceProduct.id) : undefined;
        const menu = serving?.description || order.product_description || invoiceProduct?.product_description || null;
        const name = invoiceProduct?.product_name || order.product_code ||
            (order.product_id == null ? "-" : `Produk #${order.product_id}`);
        const locations = allocations?.length ? allocations.map((allocation) => ({
            name: allocation.location?.name || (allocation.location_id == null ? "" : `Lokasi #${allocation.location_id}`),
            detail: allocation.location_detail,
            servingType: allocation.serving_type?.name ||
                (allocation.serving_type_id == null ? null : `#${allocation.serving_type_id}`),
            quantity: allocation.quantity,
        })) : [{
            name: order.location?.name || order.serving_location || serving?.locationName ||
                (order.location_id == null ? "" : `Lokasi #${order.location_id}`),
            detail: order.location_detail ?? serving?.locationDetail,
            servingType: order.serving_type || serving?.servingType,
            quantity: order.quantity,
        }];
        const key = JSON.stringify([
            order.product_id ?? order.product_code ?? `row-${index}`,
            Number(order.unit_price),
            order.product_description || invoiceProduct?.product_description,
            requestDescription,
            order.serving_time,
        ]);
        const existing = cards.get(key);
        if (existing) {
            cards.set(key, {
                ...existing,
                quantity: Number(existing.quantity ?? 0) + Number(order.quantity ?? 0),
                locations: [...(existing.locations ?? []), ...locations],
            });
            return;
        }

        cards.set(key, {
            id: `eo-${index}`,
            product_id: order.product_id,
            product_name: name,
            product_description: menu,
            quantity: order.quantity,
            unit_price: order.unit_price,
            serving: { time: formatJam(order.serving_time || serving?.time) },
            locations,
        });
    });

    const packages = [...cards.values()];
    const remainingFoodItems = foodItems.filter((item) => item.product_id == null ||
        !packages.some((card) => card.product_id === item.product_id && Number(card.unit_price) === Number(item.unit_price)),
    );

    return {
        packages: [...packages, ...remainingFoodItems.map((item) => ({
            ...item,
            id: `invoice-${item.id}`,
            serving: legacyServing.get(item.id),
        }))],
        requestDescription: [...requestDescriptions].join("\n\n"),
    };
}

const resolveAttachmentUrl = (url: string) => {
    if (/^https?:\/\//i.test(url)) {
        return url;
    }

    const backendUrl = API_URLS.sro.replace(/api\/?$/, "");

    return new URL(
        url.replace(/^\/+/, ""),
        backendUrl,
    ).toString();
};

const openAttachment = (url: string) => {
    window.open(
        resolveAttachmentUrl(url),
        "_blank",
        "noopener,noreferrer",
    );
};

const isImageFile = (fileName: string, mimeType?: string) => {
    return (
        mimeType?.startsWith("image/") ||
        /\.(jpg|jpeg|png|gif|webp|bmp|svg)(\?.*)?$/i.test(fileName)
    );
};

const InfoItem = ({
    label,
    value,
}: {
    label: string;
    value: ReactNode;
}) => (
    <div className="min-w-0 space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
        </p>

        <div className="wrap-break-word text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
            {hasValue(value) ? value : "-"}
        </div>
    </div>
);

const EventOrderContent = ({
    item,
    irItems,
    irOrders,
    onEdit,
    status,
}: EventOrderContentProps) => {
    const isIR = String(item.department_id) === IR_DEPARTMENT_ID;
    const isFinance = String(item.department_id) === "DP013";
    const orders = useMemo(() => isIR && irOrders?.length ? irOrders : [item], [isIR, irOrders, item]);
    const irSummary = isIR ? buildIrPackageCards(orders, irItems) : undefined;
    const financeDescriptions = isFinance ? readEventOrderDescriptions(item.description, item.refund_description) : null;
    const requestDescription = financeDescriptions ? financeDescriptions.description : irSummary?.requestDescription ?? item.description;
    const attachments = useMemo(() => orders.flatMap((order) => order.attachments ?? []), [orders]);

    // Attachment berbentuk URL string.
    const attachmentUrls = useMemo(
        () =>
            [...new Set(attachments.filter(
                (attachment): attachment is string =>
                    typeof attachment === "string",
            ))],
        [attachments],
    );

    // Attachment berbentuk object dari response GET Detail.
    const apiAttachments = useMemo(
        () =>
            [...new Map(attachments.filter(
                (
                    attachment,
                ): attachment is EventOrderApiAttachment =>
                    typeof attachment === "object" &&
                    attachment !== null &&
                    !(attachment instanceof File) &&
                    "url" in attachment,
            ).map((attachment) => [attachment.id, attachment])).values()],
        [attachments],
    );

    // File baru dari proses edit/upload tetap dipertahankan.
    const attachmentFiles = useMemo(
        () => [...new Set([
            ...attachments.filter(
                (attachment): attachment is File =>
                    attachment instanceof File,
            ),
            ...orders.flatMap((order) => order.attachmentFiles ?? []),
        ])],
        [attachments, orders],
    );

    // Membuat URL preview untuk file baru.
    const filePreviews = useMemo(
        () =>
            attachmentFiles.map((file) => ({
                file,
                url: URL.createObjectURL(file),
            })),
        [attachmentFiles],
    );

    // Membersihkan object URL ketika file berubah atau komponen dilepas.
    useEffect(() => {
        return () => {
            filePreviews.forEach(({ url }) => {
                URL.revokeObjectURL(url);
            });
        };
    }, [filePreviews]);

    const hasAttachments =
        attachmentUrls.length > 0 ||
        apiAttachments.length > 0 ||
        filePreviews.length > 0;

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            {/* HEADER CARD DEPARTEMEN */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/30">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400">
                        <Building2 size={19} />
                    </div>

                    <div className="min-w-0">
                        <h3 className="wrap-break-word text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {hasValue(item.department_name)
                                ? item.department_name
                                : "Nama Departemen -"}
                        </h3>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {status && (
                        <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                status.positive
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                            }`}
                        >
                            {status.label}
                        </span>
                    )}

                    {onEdit && (
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={onEdit}
                            title="Edit"
                            className="border-orange-300 text-orange-500 hover:bg-orange-50 hover:text-orange-600 dark:border-orange-500/40 dark:hover:bg-orange-500/10"
                        >
                            <FaPen className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            {/* DETAIL CARD */}
            <div className="space-y-4 p-4">
                {/* IR */}
                {isIR && (
                    <>
                        <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                            <h4 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Food & Beverage
                            </h4>

                            {irSummary?.packages.length ? (
                                <IrOrderItemCards items={irSummary.packages} kind="food" />
                            ) : (
                                <p className="text-sm text-muted-foreground">Tidak ada item F&B yang teridentifikasi.</p>
                            )}
                        </div>

                        <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                            <h4 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Retail & Merchandise
                            </h4>

                            {irItems?.merchandise.length ? <IrOrderItemCards items={irItems.merchandise} kind="merchandise" /> : (
                                <p className="text-sm text-muted-foreground">Tidak ada item merchandise yang teridentifikasi.</p>
                            )}
                        </div>
                    </>
                )}

                {/* FINANCE */}
                {isFinance && (
                    <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <InfoItem
                                label="Tanggal Cetak Tiket"
                                value={formatTanggal(item.ticket_print_date)}
                            />

                            <InfoItem
                                label="Kupon Makan"
                                value={formatRupiah(item.meal_voucher, false)}
                            />

                            <InfoItem
                                label="Kupon Belanja"
                                value={
                                    item.shopping_voucher?.length ? (
                                        <ul className="space-y-2">
                                            {item.shopping_voucher.map((voucher, index) => (
                                                <li key={index}>
                                                    <p className="wrap-break-word">{voucher.name}</p>
                                                    <p className="text-xs font-normal text-slate-600 dark:text-slate-300">
                                                        {formatRupiah(voucher.quantity, false)} kupon × {formatRupiah(voucher.pecahan)}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        "-"
                                    )
                                }
                            />
                            <InfoItem
                                label="Voucher Tour Leader"
                                value={formatRupiah(item.voucher_tour_leader, false)}
                            />
                        </div>
                        {isEventOrderRefundEnabled(item.is_refund) && (
                            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                <InfoItem label="Refund" value="Iya" />
                                <InfoItem label="Jumlah Refund" value={formatRupiah(item.refund_amount)} />
                                <InfoItem label="Nama Bank" value={item.refund_bank_name} />
                                <InfoItem label="Cabang Bank" value={item.refund_bank_branch} />
                                <InfoItem label="Nomor Rekening" value={item.refund_account_number} />
                                <InfoItem label="Nama Pemilik Rekening" value={item.refund_account_name} />
                                <InfoItem label="Nomor Telepon" value={item.refund_account_phone} />
                                <div className="col-span-full">
                                    <InfoItem
                                        label="Deskripsi Refund"
                                        value={
                                            <span className="whitespace-pre-wrap">
                                                {financeDescriptions?.refundDescription?.trim() || "-"}
                                            </span>
                                        }
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* DEPARTEMEN LAINNYA */}
                {!isIR && !isFinance && (
                    <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                        <InfoItem
                            label="Desc Request"
                            value={
                                <p className="text-sm italic leading-relaxed text-slate-600 dark:text-slate-300">
                                    "{item.description}"
                                </p>
                            }
                        />
                    </div>
                )}

                {/* DESKRIPSI TAMBAHAN */}
                {(isFinance || (isIR && hasValue(requestDescription))) && (
                    <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                        <InfoItem
                            label="Desc Request"
                            value={
                                <p className="whitespace-pre-wrap text-sm italic leading-relaxed text-slate-600 dark:text-slate-300">
                                    {requestDescription}
                                </p>
                            }
                        />
                    </div>
                )}

                {/* ATTACHMENTS - SEMUA DEPARTEMEN */}
                <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                    <InfoItem
                        label="Lampiran"
                        value={
                            hasAttachments ? (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                                    {/* FILE BARU */}
                                    {filePreviews.map(({ file, url }, index) => {
                                        const isImage = isImageFile(
                                            file.name,
                                            file.type,
                                        );

                                        return (
                                            <div
                                                key={`new-${file.name}-${index}`}
                                                className="overflow-hidden rounded-lg border border-orange-200 dark:border-orange-500/30"
                                            >
                                                {isImage ? (
                                                    <a
                                                        href={url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <img
                                                            src={url}
                                                            alt={file.name}
                                                            className="h-36 w-full bg-slate-100 object-cover"
                                                        />
                                                    </a>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            window.open(
                                                                url,
                                                                "_blank",
                                                                "noopener,noreferrer",
                                                            )
                                                        }
                                                        className="flex h-36 w-full flex-col items-center justify-center gap-2 bg-slate-50 dark:bg-slate-900"
                                                    >
                                                        <Paperclip className="h-6 w-6" />
                                                        <span className="max-w-full truncate px-2 text-sm">
                                                            {file.name}
                                                        </span>
                                                        <span className="text-[10px] text-orange-600 dark:text-orange-400">
                                                            File baru
                                                        </span>
                                                    </button>
                                                )}

                                                <div className="flex items-center justify-between gap-2 border-t border-orange-200 px-3 py-2 text-xs dark:border-orange-500/30">
                                                    <span className="truncate">
                                                        {file.name}
                                                    </span>
                                                    <span className="shrink-0 text-orange-600 dark:text-orange-400">
                                                        Baru
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {/* LAMPIRAN BERUPA URL STRING */}
                                    {attachmentUrls.map((attachment, index) => {
                                        const fileUrl = resolveAttachmentUrl(attachment);
                                        const fileName =
                                            attachment.split("/").pop() ||
                                            `Lampiran ${index + 1}`;

                                        const isImage = isImageFile(fileName);

                                        return (
                                            <div
                                                key={`url-${attachment}-${index}`}
                                                className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                                            >
                                                {isImage ? (
                                                    <a
                                                        href={fileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <img
                                                            src={fileUrl}
                                                            alt={fileName}
                                                            className="h-36 w-full bg-slate-100 object-cover"
                                                        />
                                                    </a>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openAttachment(attachment)
                                                        }
                                                        className="flex h-36 w-full flex-col items-center justify-center gap-2 bg-slate-50 dark:bg-slate-900"
                                                    >
                                                        <Paperclip className="h-6 w-6" />
                                                        <span className="max-w-full truncate px-2 text-sm">
                                                            {fileName}
                                                        </span>
                                                    </button>
                                                )}

                                                <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
                                                    <span className="truncate">
                                                        {fileName}
                                                    </span>
                                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {/* LAMPIRAN OBJECT DARI API GET DETAIL */}
                                    {apiAttachments.map((attachment) => {
                                        const fileUrl = resolveAttachmentUrl(
                                            attachment.url,
                                        );

                                        const isImage = isImageFile(
                                            attachment.name,
                                            attachment.mime_type,
                                        );

                                        return (
                                            <div
                                                key={`api-${attachment.id}`}
                                                className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                                            >
                                                {isImage ? (
                                                    <a
                                                        href={fileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <img
                                                            src={fileUrl}
                                                            alt={attachment.name}
                                                            className="h-36 w-full bg-slate-100 object-cover"
                                                        />
                                                    </a>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openAttachment(
                                                                attachment.url,
                                                            )
                                                        }
                                                        className="flex h-36 w-full flex-col items-center justify-center gap-2 bg-slate-50 dark:bg-slate-900"
                                                    >
                                                        <Paperclip className="h-6 w-6" />
                                                        <span className="max-w-full truncate px-2 text-sm">
                                                            {attachment.name}
                                                        </span>
                                                    </button>
                                                )}

                                                <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
                                                    <span className="truncate">
                                                        {attachment.name}
                                                    </span>
                                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                "-"
                            )
                        }
                    />
                </div>
            </div>
        </div>
    );
};

export default EventOrderContent;
