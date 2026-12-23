import type { IrOrderItem, IrOrderItems } from "../hooks/use-ir-order-items";
import { servingTypeOptions as penyajianOptions } from "../utils/ir-package-requests";
import axios from "axios";
import AppModal from "@/components/base-modal";
import SearchablePopover from "@/components/searchable-popover";
import DateRangePicker from "@/components/date-range-picker";
import TimePicker from "@/components/time-picker";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

import type { Departemen } from "@/features/departemen/types/departemen";
import type {
    CreateReservasiEventOrder,
    EventOrderAttachment,
    EventOrderLocation,
    EventOrderPackageRequest,
    EventOrderRefund,
    EventOrderServingAllocation,
    EventOrderServingUpdate,
    MealVoucher,
    ShoppingVoucher,
} from "../../types/reservasi";
import { isEventOrderRefundEnabled, readEventOrderDescriptions } from "../../utils/reservasi";
import { createServingAllocation, findIrPackageItem, formatIrQuantity, formatIrServingTime, getServingAllocations, isValidServingId, IR_DEPARTMENT_ID } from "../utils/ir-serving-locations";
import { EventOrderDescriptionEditor } from "./event-order-description";
import IrServingLocationsFields from "./ir-serving-locations-fields";
import EventOrderAttachments from "./event-order-attachments";
import { VoucherPanel } from "./shopping-vouchers";
import { useEventOrderAttachments } from "../hooks/use-event-order-attachments";
import { useEventOrderServingOptions } from "../hooks/use-event-order-serving-options";

import { formatDateTime, formatRupiah, formatRupiahInput, parseRupiahInput } from "@/lib/utils";

import { useEffect, useId, useState } from "react";
import { ChevronDownIcon, Plus, Trash2 } from "lucide-react";
import { FaSave } from "react-icons/fa";
import { FaDatabase } from "react-icons/fa6";

type DepartemenOptions = {
    items: Departemen[];
    search: string;
    onSearchChange: (value: string) => void;
    loading: boolean;
    error: string | null;
};

type InvoiceItem = {
    id: number | string;
    product_id: number;
    product_name?: string | null;
    product_description?: string | null;
    quantity: number | string;
    unit_price: number | string;
    subtotal?: number | string | null;
};

type EventOrderFormData = Omit<
    CreateReservasiEventOrder,
    "attachments"
> & {
    attachments?: (string | File)[] | null;
    packageRequests?: EventOrderPackageRequest[];
};

type EventOrderInitialData = Omit<
    EventOrderFormData,
    "is_refund" | "sub_department_id" | "attachments"
> & Pick<EventOrderRefund, "is_refund"> & {
    sub_department_id: string | number | null;
    location?: EventOrderLocation | null;
    attachments?: (string | File | EventOrderAttachment)[] | null;
};

type IrPackageDraft = {
    orderIndex: number;
    order: EventOrderFormData;
    selected: boolean;
};

type IrServingChanges = Omit<EventOrderServingUpdate, "orderIndex">;

type CreateEventOrderModalProps = {
    open: boolean;
    onClose: () => void;
    initialData?: EventOrderInitialData | null;
    submitting?: boolean;
} & (
        | {
            mode?: "reservation-draft";
            onSubmit: (payload: EventOrderFormData, attachments: File[], servingUpdates?: EventOrderServingUpdate[]) => Promise<void>;
            departemenOptions: DepartemenOptions;
            invoiceItems: InvoiceItem[];
            irItems?: IrOrderItems;
            irPackageDrafts?: IrPackageDraft[];
        }
        | {
            mode: "serving-location";
            initialData: EventOrderInitialData;
            onSubmit: (locationId: number | null, locationDetail: string | null) => Promise<void>;
            departemenOptions?: never;
            invoiceItems?: never;
            irItems?: never;
            irPackageDrafts?: never;
        }
    );

const emptyDepartemenOptions: DepartemenOptions = {
    items: [],
    search: "",
    onSearchChange: () => { },
    loading: false,
    error: null,
};

const emptyInvoiceItems: InvoiceItem[] = [];

function matchesIrPackage(order: EventOrderFormData, item: IrOrderItem) {
    return order.product_id != null && String(order.product_id) === String(item.product_id) &&
        Number(order.unit_price) === Number(item.unit_price) &&
        (!order.product_description || !item.product_description ||
            order.product_description.trim() === item.product_description.trim());
}

function hasValidServingQuantities(
    allocations: EventOrderServingAllocation[],
    packageQuantity: number | string | null,
) {
    if (allocations.length <= 1) return true;

    const totalQuantity = Number(packageQuantity);
    const quantities = allocations.map((allocation) => Number(allocation.quantity));
    const allocatedQuantity = quantities.reduce((sum, quantity) => sum + quantity, 0);
    return Number.isFinite(totalQuantity) &&
        quantities.every((quantity) => Number.isFinite(quantity) && quantity > 0) &&
        Math.abs(allocatedQuantity - totalQuantity) <= 1e-8;
}

const EMPTY_FORM: CreateReservasiEventOrder = {
    department_id: "",
    department_name: "",
    sub_department_id: null,
    sub_department_name: null,
    description: null,
    location_id: null,
    location_detail: null,
    product_id: null,
    product_code: null,
    product_description: null,
    quantity: null,
    unit_price: null,
    total_price: null,
    shopping_voucher: [],
    voucher_tour_leader: null,
    meal_voucher: null,
    ticket_print_date: null,
    serving_time: null,
    serving_location: null,
    serving_type: null,
    start_at: null,
    end_at: null,
    attachments: [],
    status: "draft",
    status_label: "Draft",
};

const pecahanOptions = [1000, 2000, 5000, 10000, 20000, 50000, 100000];

const getCurrentDateTime = () => formatDateTime(new Date());

const formatDateForPicker = (value: string | null | undefined) => {
    if (!value) return undefined;

    const dateOnly = value.slice(0, 10);
    const [year, month, day] = dateOnly.split("-").map(Number);

    if (!year || !month || !day) return undefined;

    return new Date(year, month - 1, day);
};

const formatDateForPayload = (date: Date | undefined) => {
    if (!date) return null;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const CreateEventOrderModal = (props: CreateEventOrderModalProps) => {
    const {
        open,
        onClose,
        initialData,
        departemenOptions = emptyDepartemenOptions,
        invoiceItems = emptyInvoiceItems,
        irItems,
        irPackageDrafts,
    } = props;
    const servingLocationOnly = props.mode === "serving-location";
    const [savingLocation, setSavingLocation] = useState(false);
    const submitting = Boolean(props.submitting || savingLocation);
    const {
        items: departemen,
        search: searchDepartemen,
        onSearchChange: setSearchDepartemen,
        loading: loadingDepartemen,
        error: departemenError,
    } = departemenOptions;

    const [formData, setFormData] =
        useState<CreateReservasiEventOrder>(EMPTY_FORM);
    const [refundAmount, setRefundAmount] = useState("");
    const [otherServingChanges, setOtherServingChanges] =
        useState<Record<number, IrServingChanges>>({});
    const [dateTime, setDateTime] = useState("");
    const [openDepartemen, setOpenDepartemen] = useState(false);
    const [selectedDepartemen, setSelectedDepartemen] =
        useState<Departemen | null>(null);

    useEffect(() => {
        if (open && openDepartemen && departemenError) {
            toast.add({
                title: "Gagal memuat departemen",
                description: departemenError,
                type: "error",
            });
        }
    }, [open, openDepartemen, departemenError]);

    const [selectedInvoiceItemId, setSelectedInvoiceItemId] = useState("");

    const voucherFieldId = useId();
    const [kuponMakan, setKuponMakan] = useState<MealVoucher[]>([]);
    const [kuponBelanja, setKuponBelanja] = useState<ShoppingVoucher[]>([
        { name: "", quantity: "", pecahan: "" },
    ]);
    const totalKuponMakan = kuponMakan.reduce((sum, voucher) => sum + (Number(voucher.quantity) || 0), 0);
    const hasGeneratedMealVouchers = Array.isArray(formData.meal_voucher);

    const isIR = formData.department_id === IR_DEPARTMENT_ID;
    const usesServingAllocations = isIR && Array.isArray(formData.serving_locations);
    const {
        lokasiPenyajianOptions, loadingLokasiPenyajian, locationLoadFailed, foodServingTypes, loadingFoodServingTypes,
    } = useEventOrderServingOptions(open, servingLocationOnly, usesServingAllocations);
    const {
        attachments, entries: attachmentEntries, draggingFiles, setDraggingFiles,
        replaceAttachments, addAttachments, removeAttachment,
    } = useEventOrderAttachments();
    const foodItems = irItems?.food ?? [];
    const allocationPackages = usesServingAllocations
        ? (irPackageDrafts?.length ? irPackageDrafts : [{ orderIndex: -1, order: formData, selected: true }])
            .map((draft) => {
                const order = draft.selected ? formData : { ...draft.order, ...otherServingChanges[draft.orderIndex] };
                const locations = order.serving_locations;
                const invoiceItem = findIrPackageItem<IrOrderItem | InvoiceItem>(
                    order,
                    irItems?.all ?? invoiceItems,
                );

                return {
                    ...draft,
                    order,
                    name: invoiceItem?.product_name?.trim() || order.product_description?.trim() ||
                        order.product_code?.trim() || "Nama paket belum tersedia",
                    menuDetail: order.product_description || invoiceItem?.product_description || "",
                    locations: locations?.length ? locations : [createServingAllocation(order.quantity ?? "")],
                };
            })
        : [];
    const selectedPackage = allocationPackages.find((item) => item.selected);
    const otherFoodItems = usesServingAllocations ? foodItems.filter((item) =>
        !allocationPackages.some(({ order }) => matchesIrPackage(order, item)),
    ) : [];
    const displayedPackages = [
        ...allocationPackages.map((draft) => ({
            key: `order-${draft.orderIndex}`,
            name: draft.name,
            quantity: draft.order.quantity,
            unitPrice: draft.order.unit_price,
            menuDetail: draft.menuDetail,
            draft,
        })),
        ...otherFoodItems.map((item) => ({
            key: `invoice-${item.id}`,
            name: item.product_name,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            menuDetail: item.product_description ?? "",
            draft: null,
        })),
    ];
    const hasFoodPackages = foodItems.length > 0;
    const [packageRequestsById, setPackageRequestsById] = useState<Record<string, EventOrderPackageRequest>>({});
    const getPackageRequest = (item: (typeof foodItems)[number]): EventOrderPackageRequest =>
        packageRequestsById[String(item.id)] ?? {
            id: item.id,
            name: item.product_name,
            time: formatIrServingTime(formData.serving_time),
            servingType: formData.serving_type ?? "",
            locationId: formData.location_id,
            locationName: formData.serving_location ?? "",
            description: item.product_description ?? "",
        };
    const updatePackageRequest = (request: EventOrderPackageRequest, changes: Partial<EventOrderPackageRequest>) => {
        setPackageRequestsById((current) => ({
            ...current,
            [String(request.id)]: { ...request, ...changes },
        }));
    };
    const foodInvoiceItems = invoiceItems.filter((item) => foodItems.some((food) => food.id === item.id));
    const foodInvoiceItem = foodInvoiceItems.find((item) => String(item.id) === selectedInvoiceItemId)
        ?? foodInvoiceItems[0];
    const isFA = formData.department_id === "DP013";
    const isEdit = Boolean(initialData);
    const refundAccountNumber = String(formData.refund_account_number ?? "").replace(/\D/g, "");
    const refundAccountPhone = String(formData.refund_account_phone ?? "").replace(/\D/g, "");
    const selectedLocation = lokasiPenyajianOptions.find(
        (item) => item.id === formData.location_id,
    );

    const namaKaryawan = localStorage.getItem("namakaryawan") ?? "";
    const departemenPembuat = localStorage.getItem("departemen") ?? "";

    const requestName = `${namaKaryawan}${departemenPembuat ? ` - ${departemenPembuat}` : ""}`;

    const updateField = <K extends keyof CreateReservasiEventOrder>(
        field: K,
        value: CreateReservasiEventOrder[K],
    ) => {
        setFormData((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const updatePackageServing = (draft: IrPackageDraft, changes: IrServingChanges) => {
        if (draft.selected) {
            setFormData((current) => ({ ...current, ...changes }));
        } else {
            setOtherServingChanges((current) => ({
                ...current,
                [draft.orderIndex]: { ...current[draft.orderIndex], ...changes },
            }));
        }
    };

    // Inisialisasi form hanya ketika modal dibuka atau data edit berubah.
    useEffect(() => {
        if (!open) return;

        setDateTime(getCurrentDateTime());
        setRefundAmount(String(initialData?.refund_amount ?? ""));
        setOtherServingChanges({});
        setPackageRequestsById(Object.fromEntries(
            (initialData?.packageRequests ?? []).map((request) => [String(request.id), request]),
        ));

        if (initialData) {
            const { location, packageRequests: _packageRequests, ...savedOrder } = initialData;
            const savedDescriptions = initialData.department_id === "DP013"
                ? readEventOrderDescriptions(initialData.description, initialData.refund_description)
                : null;
            const savedFiles = (initialData.attachments ?? []).filter(
                (item): item is File => item instanceof File,
            );

            setFormData({
                ...EMPTY_FORM,
                ...savedOrder,
                ...(savedDescriptions && {
                    description: savedDescriptions.description,
                    refund_description: savedDescriptions.refundDescription,
                }),
                sub_department_id: savedOrder.sub_department_id == null
                    ? null
                    : String(savedOrder.sub_department_id),
                location_id: savedOrder.location_id ?? location?.id ?? null,
                serving_location: location?.name || savedOrder.serving_location,
                is_refund: isEventOrderRefundEnabled(initialData.is_refund) ? 1 : 0,
                attachments: savedFiles,
            });

            setKuponMakan(
                Array.isArray(initialData.meal_voucher)
                    ? initialData.meal_voucher.map((item) => ({
                        ...item,
                        quantity: String(item.quantity ?? ""),
                    }))
                    : initialData.meal_voucher != null
                        ? [{ name: "Kupon Makan", quantity: String(initialData.meal_voucher) }]
                        : [],
            );

            setKuponBelanja(
                Array.isArray(initialData.shopping_voucher) &&
                    initialData.shopping_voucher.length > 0
                    ? initialData.shopping_voucher.map((item) => ({
                        name: item.name,
                        quantity: String(item.quantity),
                        pecahan: String(item.pecahan),
                    }))
                    : [{ name: "", quantity: "", pecahan: "" }],
            );

            replaceAttachments(savedFiles);

            const department = departemen.find(
                (item) =>
                    String(item.id_dept) === String(initialData.department_id),
            );

            setSelectedDepartemen(department ?? null);

            const matchedItem = invoiceItems.find(
                (item) =>
                    item.product_id === initialData.product_id &&
                    (item.product_description ?? item.product_name) ===
                    initialData.product_description &&
                    Number(item.quantity) === Number(initialData.quantity) &&
                    Number(item.unit_price) === Number(initialData.unit_price),
            );

            setSelectedInvoiceItemId(
                matchedItem ? String(matchedItem.id) : "",
            );
        } else {
            setFormData({ ...EMPTY_FORM });
            setSelectedDepartemen(null);
            setSelectedInvoiceItemId("");
            replaceAttachments([]);

            setKuponMakan([]);
            setKuponBelanja([
                { name: "", quantity: "", pecahan: "" },
            ]);
        }

    }, [open, initialData, replaceAttachments]);

    const clearForm = () => {
        setFormData({ ...EMPTY_FORM });
        setRefundAmount("");
        setOtherServingChanges({});
        setSelectedDepartemen(null);
        setSelectedInvoiceItemId("");
        setSearchDepartemen("");
        setOpenDepartemen(false);
        setKuponMakan([]);
        setKuponBelanja([]);
        replaceAttachments([]);
    };

    const handleClose = () => {
        if (submitting) return;

        clearForm();
        onClose();
    };

    const handleSelectDepartemen = (item: Departemen) => {
        setSelectedDepartemen(item);

        setFormData((current) => ({
            ...current,
            department_id: String(item.id_dept),
            department_name: String(item.departemen),
        }));

        setOpenDepartemen(false);
        setSearchDepartemen("");
    };

    const handleAddKuponBelanja = () => {
        setKuponBelanja((current) => [
            ...current,
            { name: "", quantity: "", pecahan: "" },
        ]);
    };

    const handleChangeKuponMakan = (index: number, quantity: string) => {
        setKuponMakan((current) =>
            current.map((item, i) => i === index ? { ...item, quantity } : item),
        );
    };

    const handleDeleteKuponBelanja = (index: number) => {
        setKuponBelanja((current) =>
            current.filter((_, i) => i !== index),
        );
    };

    const handleChangeKuponBelanja = (
        index: number,
        field: "name" | "quantity" | "pecahan",
        value: string,
    ) => {
        setKuponBelanja((current) =>
            current.map((item, i) =>
                i === index ? { ...item, [field]: value } : item,
            ),
        );
    };

    const handleSubmit = async () => {
        if (submitting || !formData.department_id) return;

        if (props.mode === "serving-location") {
            setSavingLocation(true);
            try {
                await props.onSubmit(formData.location_id, formData.location_detail?.trim() || null);
                toast.add({ title: "Lokasi penyajian berhasil diperbarui", type: "success" });
                onClose();
            } catch (error) {
                const message = axios.isAxiosError<{ message?: string }>(error)
                    ? error.response?.data?.message ?? error.message
                    : error instanceof Error ? error.message : undefined;
                toast.add({ title: "Submit lokasi penyajian gagal", description: message, type: "error" });
            } finally {
                setSavingLocation(false);
            }
            return;
        }

        const invalidPackageIndex = allocationPackages.findIndex((item) =>
            (item.selected || otherServingChanges[item.orderIndex]?.serving_locations !== undefined) &&
            !hasValidServingQuantities(item.locations, item.order.quantity),
        );
        if (invalidPackageIndex !== -1) {
            toast.add({
                title: `Jumlah pax per lokasi harus sesuai dengan total Paket ${invalidPackageIndex + 1}.`,
                type: "warning",
            });
            return;
        }

        const missingServingFieldsIndex = allocationPackages.findIndex((item) =>
            (item.selected || otherServingChanges[item.orderIndex]?.serving_locations !== undefined) &&
            item.locations.some((location) =>
                !isValidServingId(location.location_id) || !isValidServingId(location.serving_type_id),
            ),
        );
        if (missingServingFieldsIndex !== -1) {
            toast.add({
                title: `Isi tempat dan jenis penyajian untuk setiap lokasi Paket ${missingServingFieldsIndex + 1}.`,
                type: "warning",
            });
            return;
        }

        const packageItem = isIR && !usesServingAllocations ? foodInvoiceItem : undefined;
        const packageQuantity = Number(packageItem?.quantity) || 0;
        const packagePrice = Number(packageItem?.unit_price) || 0;
        const packageRequests = isIR && !usesServingAllocations && hasFoodPackages
            ? foodItems.map(getPackageRequest)
            : undefined;
        const primaryRequest = packageRequests?.find((request) => request.id === packageItem?.id)
            ?? packageRequests?.[0];
        const isRefund = isFA && formData.is_refund === 1;
        const hasMealVoucherQuantity = kuponMakan.some((item) => String(item.quantity ?? "").trim() !== "");
        if (isFA && (kuponMakan.some((item) =>
            !Number.isSafeInteger(Number(item.quantity ?? 0)) || Number(item.quantity ?? 0) < 0,
        ) || !Number.isSafeInteger(totalKuponMakan))) {
            toast.add({
                title: "Isi jumlah kupon makan dengan benar.",
                description: "Jumlah kupon harus berupa bilangan bulat minimal 0.",
                type: "warning",
            });
            return;
        }

        let mealVoucher = formData.meal_voucher;
        if (isFA && hasGeneratedMealVouchers) {
            mealVoucher = kuponMakan.map((item) => ({
                ...item,
                quantity: Number(item.quantity ?? 0),
            }));
        } else if (isFA && kuponMakan.length > 0) {
            mealVoucher = hasMealVoucherQuantity ? totalKuponMakan : null;
        }

        const payload: EventOrderFormData = {
            ...formData,
            ...(selectedPackage && {
                serving_locations: getServingAllocations(selectedPackage.locations, formData.quantity),
            }),
            ...(primaryRequest && {
                packageRequests,
                serving_time: primaryRequest.time || null,
                serving_type: primaryRequest.servingType || null,
                location_id: primaryRequest.locationId,
                serving_location: primaryRequest.locationName || null,
            }),
            ...(packageItem && {
                product_id: packageItem.product_id,
                product_code: null,
                product_description: packageItem.product_description ?? packageItem.product_name ?? null,
                quantity: packageQuantity,
                unit_price: packagePrice,
                total_price: Number(packageItem.subtotal) || packageQuantity * packagePrice,
            }),
            ...(!isIR && {
                location_id: null,
                location_detail: null,
                serving_location: null,
                serving_type: null,
                serving_time: null,
                serving_locations: null,
            }),
            is_refund: isFA ? formData.is_refund ?? 0 : undefined,
            refund_amount: isFA ? Number(isRefund ? refundAmount : "") : undefined,
            refund_description: isFA
                ? (isRefund ? formData.refund_description?.trim() || null : null)
                : undefined,
            refund_bank_name: isFA ? (isRefund ? formData.refund_bank_name?.trim() || null : null) : undefined,
            refund_bank_branch: isFA ? (isRefund ? formData.refund_bank_branch?.trim() || null : null) : undefined,
            refund_account_number: isFA ? (isRefund ? refundAccountNumber || null : null) : undefined,
            refund_account_name: isFA ? (isRefund ? formData.refund_account_name?.trim() || null : null) : undefined,
            refund_account_phone: isFA ? (isRefund ? refundAccountPhone || null : null) : undefined,
            meal_voucher: mealVoucher,
            shopping_voucher: kuponBelanja
                .filter(
                    (item) =>
                        item.name.trim() !== "" &&
                        item.quantity.trim() !== "" &&
                        item.pecahan.trim() !== "",
                )
                .map((item) => ({
                    name: item.name,
                    quantity: item.quantity,
                    pecahan: item.pecahan,
                })),
            department_id: String(formData.department_id),
            department_name: formData.department_name,
            attachments,
            status: formData.status || "draft",
            status_label: formData.status_label || "Draft",
        };

        try {
            const servingUpdates = allocationPackages.flatMap((item) => {
                const changes = otherServingChanges[item.orderIndex];
                if (item.selected || !changes) return [];

                return [{
                    ...changes,
                    orderIndex: item.orderIndex,
                    ...(changes.serving_locations && {
                        serving_locations: getServingAllocations(item.locations, item.order.quantity),
                    }),
                }];
            });
            await props.onSubmit(payload, attachments, servingUpdates);
            toast.add({
                title: isEdit ? "Perubahan Event Order diterapkan." : "Event Order ditambahkan.",
                type: "success",
            });
            clearForm();
            onClose();
        } catch (error) {
            toast.add({
                title: "Event Order gagal disimpan",
                description: error instanceof Error ? error.message : undefined,
                type: "error",
            });
        }
    };

    const savedLocationId = initialData?.location_id ?? initialData?.location?.id;
    const savedLocationName = initialData?.location?.name || initialData?.serving_location;
    const locationUnavailable = submitting || loadingLokasiPenyajian || locationLoadFailed;
    const locationSelectionDisabled = locationUnavailable || !lokasiPenyajianOptions.length;
    const locationPlaceholder = loadingLokasiPenyajian ? "Memuat lokasi..." :
        locationLoadFailed ? "Gagal memuat lokasi" :
            lokasiPenyajianOptions.length ? "Pilih tempat penyajian" : "Belum ada lokasi aktif";
    const servingLocationField = (
        <Field className="min-w-0">
            <FieldLabel htmlFor="event-order-serving-location">Tempat Penyajian</FieldLabel>
            <Select
                value={formData.location_id == null
                    ? (servingLocationOnly ? "none" : null)
                    : String(formData.location_id)}
                onValueChange={(value) => {
                    const location = lokasiPenyajianOptions.find((item) => String(item.id) === value);
                    if (servingLocationOnly && savedLocationId != null && value === String(savedLocationId)) {
                        setFormData((current) => ({
                            ...current,
                            location_id: savedLocationId,
                            serving_location: location?.name ?? savedLocationName ?? null,
                        }));
                    } else {
                        setFormData((current) => ({
                            ...current,
                            location_id: location?.id ?? null,
                            serving_location: location?.name ?? null,
                        }));
                    }
                }}
                disabled={servingLocationOnly ? locationUnavailable : locationSelectionDisabled}
            >
                <SelectTrigger id="event-order-serving-location">
                    <SelectValue className="min-w-0">
                        <span className="truncate">
                            {selectedLocation?.name || formData.serving_location || locationPlaceholder}
                        </span>
                    </SelectValue>
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                    {servingLocationOnly && <SelectItem value="none">Tanpa lokasi</SelectItem>}
                    {servingLocationOnly && savedLocationId != null &&
                        !lokasiPenyajianOptions.some((item) => item.id === savedLocationId) && (
                            <SelectItem value={String(savedLocationId)}>
                                {savedLocationName || `Lokasi #${savedLocationId}`}
                            </SelectItem>
                        )}
                    {lokasiPenyajianOptions.map((item) => (
                        <SelectItem key={item.id} value={String(item.id)}>
                            <span className="whitespace-normal wrap-anywhere">{item.name}</span>
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );

    const footer = (
        <div className="flex justify-end gap-3">
            <Button type="button" variant="destructive" onClick={handleClose} disabled={submitting}>
                Batal
            </Button>
            <Button
                type="button"
                variant="primer"
                onClick={() => void handleSubmit()}
                disabled={submitting || !formData.department_id}
            >
                <FaSave size={14} />
                {submitting ? "Memproses..." : servingLocationOnly ? "Submit" : "Simpan"}
            </Button>
        </div>
    );

    if (servingLocationOnly) {
        return (
            <AppModal
                open={open}
                onClose={handleClose}
                title="Edit Event Order"
                icon={<FaDatabase />}
                footer={footer}
                className="max-w-lg"
                scrollContentOnly
            >
                <AppModal.Section title="Lokasi Penyajian" showHeader={false} scrollContent>
                    <div className="space-y-4">
                        {servingLocationField}
                        <Field>
                            <FieldLabel>Detail Lokasi</FieldLabel>
                            <Textarea
                                value={formData.location_detail ?? ""}
                                onChange={(event) => updateField("location_detail", event.target.value)}
                                maxLength={255}
                                rows={3}
                                disabled={submitting}
                            />
                        </Field>
                    </div>
                </AppModal.Section>
            </AppModal>
        );
    }

    return (
        <AppModal
            open={open}
            onClose={handleClose}
            title={isEdit ? "Edit Event Order" : "Create Event Order"}
            icon={<FaDatabase />}
            footer={footer}
            scrollContentOnly
        >
            <AppModal.Section title="Event Order" showHeader={false} scrollContent>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <Field>
                        <FieldLabel>Date</FieldLabel>
                        <Input
                            value={dateTime}
                            readOnly
                            className="bg-slate-100"
                        />
                    </Field>

                    <Field>
                        <FieldLabel>Request Name</FieldLabel>
                        <Input
                            value={requestName}
                            readOnly
                            className="bg-slate-100"
                        />
                    </Field>

                    <Field className="md:col-span-2">
                        <FieldLabel>
                            Departemen Tujuan
                            <span className="text-red-500"> *</span>
                        </FieldLabel>

                        <SearchablePopover<Departemen>
                            open={isEdit ? false : openDepartemen}
                            onOpenChange={isEdit ? () => { } : setOpenDepartemen}
                            search={searchDepartemen}
                            onSearchChange={setSearchDepartemen}
                            placeholder="Pilih departemen"
                            selectedLabel={
                                selectedDepartemen?.departemen ??
                                formData.department_name ??
                                null
                            }
                            selectedKey={formData.department_id || null}
                            items={departemen}
                            onSelect={handleSelectDepartemen}
                            renderItem={(item) => item.departemen}
                            getKey={(item) => String(item.id_dept)}
                            emptyText={
                                loadingDepartemen
                                    ? "Memuat departemen..."
                                    : departemenError
                                        ? "Departemen tidak tersedia"
                                        : "Departemen tidak ditemukan"
                            }
                        />
                    </Field>

                    {/* FORM IR */}
                    {isIR && (
                        <div className="grid grid-cols-1 gap-4 md:col-span-2 md:grid-cols-2">
                            <div className="border-t pt-4 md:col-span-2">
                                <h3 className="font-semibold text-slate-700 dark:text-slate-200">
                                    Food & Beverage
                                </h3>
                            </div>

                            {usesServingAllocations ? (
                                <div className="space-y-5 md:col-span-2">
                                    {displayedPackages.map(({ key, name, quantity, unitPrice, menuDetail, draft }, index) => (
                                        <fieldset key={key} className="min-w-0 space-y-4 rounded-xl border border-border p-4">
                                            <legend className="max-w-full px-2 text-sm font-semibold wrap-anywhere">
                                                Paket {index + 1} · {name}
                                            </legend>
                                            <div className={`grid gap-4 ${draft ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                                                <Field>
                                                    <FieldLabel>Jumlah Pax</FieldLabel>
                                                    <Input value={formatIrQuantity(quantity)} readOnly />
                                                </Field>
                                                <Field>
                                                    <FieldLabel>Harga</FieldLabel>
                                                    <Input value={formatRupiah(unitPrice)} readOnly />
                                                </Field>
                                                {draft && (
                                                    <Field>
                                                        <FieldLabel htmlFor={`ir-package-${index + 1}-time`}>Jam Penyajian</FieldLabel>
                                                        <TimePicker
                                                            id={`ir-package-${index + 1}-time`}
                                                            value={formatIrServingTime(draft.order.serving_time)}
                                                            onChange={(time) => updatePackageServing(draft, { serving_time: time || null })}
                                                            placeholder="Pilih jam penyajian"
                                                            disabled={submitting}
                                                            clearable
                                                        />
                                                    </Field>
                                                )}
                                            </div>
                                            <Field>
                                                <FieldLabel htmlFor={`ir-package-${index + 1}-menu`}>Detail Menu</FieldLabel>
                                                <Textarea
                                                    id={`ir-package-${index + 1}-menu`}
                                                    value={menuDetail}
                                                    readOnly
                                                    placeholder="-"
                                                    rows={2}
                                                />
                                            </Field>
                                            {draft && (
                                                <IrServingLocationsFields
                                                    idPrefix={`ir-package-${index + 1}`}
                                                    allocations={draft.locations}
                                                    totalQuantity={quantity ?? ""}
                                                    locations={lokasiPenyajianOptions}
                                                    locationPlaceholder={locationPlaceholder}
                                                    locationDisabled={locationSelectionDisabled}
                                                    servingTypes={foodServingTypes}
                                                    loadingServingTypes={loadingFoodServingTypes}
                                                    onChange={(allocations) => updatePackageServing(draft, { serving_locations: allocations })}
                                                />
                                            )}
                                        </fieldset>
                                    ))}
                                </div>
                            ) : hasFoodPackages ? (
                                <div className="space-y-5 md:col-span-2">
                                    {foodItems.map((item, index) => {
                                        const request = getPackageRequest(item);
                                        return (
                                            <fieldset key={item.id} className="min-w-0 space-y-4 rounded-xl border border-border p-4">
                                                <legend className="max-w-full px-2 text-sm font-semibold wrap-anywhere">
                                                    Paket {index + 1} · {item.product_name}
                                                </legend>
                                                <div className="grid gap-4 sm:grid-cols-3">
                                                    <Field>
                                                        <FieldLabel>Jumlah Pax</FieldLabel>
                                                        <Input value={formatIrQuantity(item.quantity)} readOnly />
                                                    </Field>
                                                    <Field>
                                                        <FieldLabel>Harga</FieldLabel>
                                                        <Input value={formatRupiah(item.unit_price)} readOnly />
                                                    </Field>
                                                    <Field>
                                                        <FieldLabel htmlFor={`serving-time-${item.id}`}>Jam Penyajian</FieldLabel>
                                                        <TimePicker
                                                            id={`serving-time-${item.id}`}
                                                            value={formatIrServingTime(request.time)}
                                                            onChange={(time) => updatePackageRequest(request, { time })}
                                                            placeholder="Pilih jam penyajian"
                                                            disabled={submitting}
                                                            clearable
                                                        />
                                                    </Field>
                                                    <Field className="sm:col-span-3">
                                                        <EventOrderDescriptionEditor
                                                            label="Detail Menu"
                                                            value={request.description}
                                                            onChange={(description) => updatePackageRequest(request, { description })}
                                                            disabled={submitting}
                                                        />
                                                    </Field>
                                                </div>
                                                <div className="space-y-3 border-t border-border pt-4">
                                                    <h4 className="text-sm font-semibold">Lokasi Penyajian</h4>
                                                    <div className="grid gap-3 sm:grid-cols-2">
                                                        <Field>
                                                            <FieldLabel htmlFor={`package-serving-type-${item.id}`}>Jenis Penyajian</FieldLabel>
                                                            <Select
                                                                value={request.servingType}
                                                                onValueChange={(value) => updatePackageRequest(request, { servingType: value ?? "" })}
                                                            >
                                                                <SelectTrigger id={`package-serving-type-${item.id}`}>
                                                                    <SelectValue placeholder="Pilih jenis penyajian" />
                                                                </SelectTrigger>
                                                                <SelectContent align="start" alignItemWithTrigger={false}>
                                                                    {penyajianOptions.map((option) => (
                                                                        <SelectItem key={option} value={option}>{option}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </Field>
                                                        <Field className="min-w-0">
                                                            <FieldLabel htmlFor={`package-location-${item.id}`}>Tempat Penyajian</FieldLabel>
                                                            <Select
                                                                value={request.locationId === null ? "none" : String(request.locationId)}
                                                                disabled={locationUnavailable}
                                                                onValueChange={(value) => {
                                                                    const location = lokasiPenyajianOptions.find((option) => String(option.id) === value);
                                                                    updatePackageRequest(request, {
                                                                        locationId: location?.id ?? null,
                                                                        locationName: location?.name ?? "",
                                                                    });
                                                                }}
                                                            >
                                                                <SelectTrigger id={`package-location-${item.id}`}>
                                                                    <SelectValue className="min-w-0">
                                                                        <span className="truncate">{request.locationName || locationPlaceholder}</span>
                                                                    </SelectValue>
                                                                </SelectTrigger>
                                                                <SelectContent align="start" alignItemWithTrigger={false}>
                                                                    <SelectItem value="none">Tanpa lokasi</SelectItem>
                                                                    {lokasiPenyajianOptions.map((location) => (
                                                                        <SelectItem key={location.id} value={String(location.id)}>
                                                                            <span className="whitespace-normal wrap-anywhere">{location.name}</span>
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </Field>
                                                    </div>
                                                </div>
                                            </fieldset>
                                        );
                                    })}
                                </div>
                            ) : (
                                <Field>
                                    <FieldLabel>Paket</FieldLabel>
                                    <Select
                                        value={foodInvoiceItem ? String(foodInvoiceItem.id) : ""}
                                        onValueChange={(value) => setSelectedInvoiceItemId(value ?? "")}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Pilih paket dari invoice" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {foodInvoiceItems.map((item) => (
                                                <SelectItem
                                                    key={item.id}
                                                    value={String(item.id)}
                                                >
                                                    {item.product_name ?? item.product_description}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>
                            )}

                            {!usesServingAllocations && !hasFoodPackages && (
                                <Field>
                                    <FieldLabel htmlFor="event-order-serving-type">Jenis Penyajian</FieldLabel>
                                    <Select
                                        value={formData.serving_type ?? ""}
                                        onValueChange={(value) =>
                                            updateField("serving_type", value || null)
                                        }
                                    >
                                        <SelectTrigger id="event-order-serving-type" className="w-full">
                                            <SelectValue placeholder="Pilih jenis penyajian" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {penyajianOptions.map((item) => (
                                                <SelectItem key={item} value={item}>
                                                    {item}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>
                            )}

                            {!usesServingAllocations && !hasFoodPackages && (
                                <div className="grid gap-4 sm:grid-cols-3 md:col-span-2">
                                    <Field>
                                        <FieldLabel>Jumlah Pax</FieldLabel>
                                        <Input
                                            value={formatIrQuantity(foodInvoiceItem?.quantity ?? formData.quantity)}
                                            readOnly
                                            placeholder="Auto fill"
                                            className="bg-slate-100"
                                        />
                                    </Field>
                                    <Field>
                                        <FieldLabel>Harga</FieldLabel>
                                        <Input
                                            value={formatRupiah(foodInvoiceItem?.unit_price ?? formData.unit_price)}
                                            readOnly
                                            placeholder="Auto fill"
                                            className="bg-slate-100"
                                        />
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="event-order-serving-time">Jam Penyajian</FieldLabel>
                                        <TimePicker
                                            id="event-order-serving-time"
                                            value={formatIrServingTime(formData.serving_time)}
                                            onChange={(time) => updateField("serving_time", time || null)}
                                            placeholder="Pilih jam penyajian"
                                            disabled={submitting}
                                            clearable
                                        />
                                    </Field>
                                </div>
                            )}

                            {!usesServingAllocations && !hasFoodPackages && servingLocationField}

                            {!usesServingAllocations && !hasFoodPackages && (
                                <Field className="md:col-span-2">
                                    <FieldLabel>Detail Menu</FieldLabel>
                                    <Textarea
                                        value={foodInvoiceItem?.product_description ?? formData.product_description ?? ""}
                                        readOnly
                                        placeholder="Auto fill"
                                        className="bg-slate-100"
                                    />
                                </Field>
                            )}

                            {!!irItems?.merchandise.length && (
                                <div className="space-y-4 border-t pt-4 md:col-span-2">
                                    <h3 className="font-semibold text-slate-700 dark:text-slate-200">Retail &amp; Merchandise</h3>
                                    {irItems.merchandise.map((item, index) => (
                                        <fieldset key={item.id} className="grid min-w-0 gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
                                            <legend className="max-w-full px-2 text-sm font-semibold wrap-anywhere">
                                                Barang {index + 1} · {item.product_name}
                                            </legend>
                                            <Field>
                                                <FieldLabel>Jumlah</FieldLabel>
                                                <Input value={formatIrQuantity(item.quantity)} readOnly />
                                            </Field>
                                            <Field>
                                                <FieldLabel>Harga</FieldLabel>
                                                <Input value={formatRupiah(item.unit_price)} readOnly />
                                            </Field>
                                            {item.product_description && (
                                                <Field className="sm:col-span-2">
                                                    <FieldLabel>Detail Barang</FieldLabel>
                                                    <Textarea value={item.product_description} rows={2} readOnly />
                                                </Field>
                                            )}
                                        </fieldset>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* FORM FA */}
                    {isFA && (
                        <div className="grid grid-cols-1 gap-4 md:col-span-2 md:grid-cols-2">
                            <div className="border-t pt-4 md:col-span-2">
                                <h3 className="font-semibold text-slate-700 dark:text-slate-200">
                                    Detail Request FA
                                </h3>
                            </div>

                            <Field>
                                <FieldLabel>Tanggal Cetak Tiket</FieldLabel>
                                <DateRangePicker
                                    mode="single"
                                    value={formatDateForPicker(formData.ticket_print_date)}
                                    onChange={(date) =>
                                        updateField("ticket_print_date", formatDateForPayload(date))
                                    }
                                />
                            </Field>

                            <VoucherPanel
                                title="Kupon Makan"
                                className="md:col-span-2"
                            >
                                <div className="divide-y px-3 sm:px-4">
                                    {kuponMakan.length === 0 && (
                                        <p className="py-3 text-sm text-muted-foreground">Belum ada kupon makan dari hasil generate Event Order.</p>
                                    )}
                                    {kuponMakan.map((item, index) => (
                                        <div
                                            key={index}
                                            className="grid grid-cols-1 items-center gap-2 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:gap-3"
                                        >
                                            <div className="min-w-0 space-y-1">
                                                <p className="text-xs text-muted-foreground">Nama Kupon</p>
                                                <p className="wrap-anywhere text-sm font-semibold">{item.name}</p>
                                            </div>
                                            <Field className="min-w-0">
                                                <FieldLabel htmlFor={`${voucherFieldId}-meal-${index}-quantity`}>Jumlah</FieldLabel>
                                                <Input
                                                    id={`${voucherFieldId}-meal-${index}-quantity`}
                                                    type="number"
                                                    inputMode="numeric"
                                                    min="0"
                                                    step="1"
                                                    value={item.quantity ?? ""}
                                                    disabled={submitting}
                                                    onChange={(event) => handleChangeKuponMakan(index, event.target.value)}
                                                    placeholder="Jumlah"
                                                />
                                            </Field>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex items-center justify-between gap-2 border-t px-3 py-3 text-sm font-semibold sm:px-4">
                                    <span>Total Kupon Makan</span>
                                    <span className="tabular-nums">{formatRupiah(totalKuponMakan, false)} kupon</span>
                                </div>
                            </VoucherPanel>

                            <VoucherPanel
                                title="Kupon Belanja"
                                className="md:col-span-2"
                                action={
                                    <Button type="button" variant="success" size="sm" onClick={handleAddKuponBelanja}>
                                        <Plus size={16} aria-hidden="true" />
                                        Tambah Kupon
                                    </Button>
                                }
                            >
                                <div className="divide-y px-3 sm:px-4">
                                    {kuponBelanja.map((item, index) => (
                                        <div
                                            key={index}
                                            className="grid grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)_auto] items-end gap-2 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,0.75fr)_minmax(0,1.25fr)_auto] sm:gap-3"
                                        >
                                            <Field className="min-w-0 col-span-full sm:col-span-1">
                                                <FieldLabel htmlFor={`${voucherFieldId}-${index}-name`}>Nama Voucher</FieldLabel>
                                                <Input
                                                    id={`${voucherFieldId}-${index}-name`}
                                                    placeholder="Masukkan nama voucher"
                                                    value={item.name}
                                                    onChange={(event) =>
                                                        handleChangeKuponBelanja(index, "name", event.target.value)
                                                    }
                                                />
                                            </Field>

                                            <Field className="min-w-0">
                                                <FieldLabel htmlFor={`${voucherFieldId}-${index}-quantity`}>Jumlah</FieldLabel>
                                                <Input
                                                    id={`${voucherFieldId}-${index}-quantity`}
                                                    type="number"
                                                    inputMode="numeric"
                                                    min="0"
                                                    value={item.quantity}
                                                    onChange={(event) =>
                                                        handleChangeKuponBelanja(index, "quantity", event.target.value)
                                                    }
                                                    placeholder="Jumlah"
                                                />
                                            </Field>

                                            <Field className="min-w-0">
                                                <FieldLabel htmlFor={`${voucherFieldId}-${index}-denomination`}>
                                                    Pecahan
                                                </FieldLabel>

                                                <Select
                                                    value={item.pecahan}
                                                    onValueChange={(value) =>
                                                        handleChangeKuponBelanja(index, "pecahan", value ?? "")
                                                    }
                                                >
                                                    <SelectTrigger
                                                        id={`${voucherFieldId}-${index}-denomination`}
                                                        className="min-w-0 px-2.5"
                                                    >
                                                        <SelectValue placeholder="Pilih">
                                                            {item.pecahan
                                                                ? formatRupiah(Number(item.pecahan))
                                                                : "Pilih"}
                                                        </SelectValue>
                                                    </SelectTrigger>

                                                    <SelectContent>
                                                        {pecahanOptions.map((pecahan) => (
                                                            <SelectItem
                                                                key={pecahan}
                                                                value={String(pecahan)}
                                                            >
                                                                {formatRupiah(pecahan)}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </Field>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                aria-label={`Hapus kupon ${index + 1}`}
                                                disabled={kuponBelanja.length === 1}
                                                onClick={() => handleDeleteKuponBelanja(index)}
                                                className="h-10 w-10 text-muted-foreground hover:text-destructive"
                                            >
                                                <Trash2 size={16} aria-hidden="true" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </VoucherPanel>

                            <Field>
                                <FieldLabel>Voucher TL</FieldLabel>
                                <Input
                                    type="number"
                                    min="0"
                                    value={formData.voucher_tour_leader ?? ""}
                                    onChange={(event) =>
                                        updateField(
                                            "voucher_tour_leader",
                                            event.target.value ? Number(event.target.value) : null,
                                        )
                                    }
                                    placeholder="Masukkan jumlah"
                                />
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="event-order-is-refund">Refund</FieldLabel>
                                <DropdownMenu modal={false}>
                                    <DropdownMenuTrigger
                                        id="event-order-is-refund"
                                        render={<Button type="button" variant="outline" className="w-full justify-between" />}
                                    >
                                        {formData.is_refund === 1 ? "Iya" : "Tidak"}
                                        <ChevronDownIcon className="size-4 text-muted-foreground" />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent positionerClassName="z-[100001]">
                                        <DropdownMenuRadioGroup
                                            value={formData.is_refund ?? 0}
                                            onValueChange={(value: 0 | 1) =>
                                                updateField("is_refund", value)
                                            }
                                        >
                                            <DropdownMenuRadioItem value={1}>Iya</DropdownMenuRadioItem>
                                            <DropdownMenuRadioItem value={0}>Tidak</DropdownMenuRadioItem>
                                        </DropdownMenuRadioGroup>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </Field>

                            {formData.is_refund === 1 && (
                                <>
                                    <Field>
                                        <FieldLabel htmlFor="event-order-refund-amount">
                                            Jumlah Refund (Rp)
                                        </FieldLabel>
                                        <Input
                                            id="event-order-refund-amount"
                                            type="text"
                                            inputMode="decimal"
                                            placeholder="Rp 0"
                                            value={formatRupiahInput(refundAmount)}
                                            onChange={(event) => {
                                                const amount = parseRupiahInput(event.currentTarget.value);
                                                if (amount !== null) setRefundAmount(amount);
                                            }}
                                        />
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="refund_bank_name">Nama Bank</FieldLabel>
                                        <Input
                                            id="refund_bank_name"
                                            type="text"
                                            value={formData.refund_bank_name ?? ""}
                                            onChange={(event) =>
                                                updateField("refund_bank_name", event.target.value)
                                            }
                                        />
                                    </Field>

                                    <Field>
                                        <FieldLabel htmlFor="refund_bank_branch">Cabang Bank</FieldLabel>
                                        <Input
                                            id="refund_bank_branch"
                                            type="text"
                                            value={formData.refund_bank_branch ?? ""}
                                            onChange={(event) =>
                                                updateField("refund_bank_branch", event.target.value)
                                            }
                                        />
                                    </Field>

                                    <Field>
                                        <FieldLabel htmlFor="refund_account_number">Nomor Rekening</FieldLabel>
                                        <Input
                                            id="refund_account_number"
                                            inputMode="numeric"
                                            value={refundAccountNumber}
                                            onChange={(event) =>
                                                updateField("refund_account_number", event.currentTarget.value.replace(/\D/g, ""))
                                            }
                                        />
                                    </Field>

                                    <Field>
                                        <FieldLabel htmlFor="refund_account_name">Nama Pemilik Rekening</FieldLabel>
                                        <Input
                                            id="refund_account_name"
                                            type="text"
                                            value={formData.refund_account_name ?? ""}
                                            onChange={(event) =>
                                                updateField("refund_account_name", event.target.value)
                                            }
                                        />
                                    </Field>

                                    <Field>
                                        <FieldLabel htmlFor="refund_account_phone">Nomor Telepon</FieldLabel>
                                        <Input
                                            id="refund_account_phone"
                                            inputMode="numeric"
                                            value={refundAccountPhone}
                                            onChange={(event) =>
                                                updateField("refund_account_phone", event.currentTarget.value.replace(/\D/g, ""))
                                            }
                                        />
                                    </Field>

                                    <Field className="md:col-span-2">
                                        <EventOrderDescriptionEditor
                                            label="Deskripsi Refund"
                                            value={formData.refund_description}
                                            onChange={(description) => updateField("refund_description", description)}
                                            placeholder="Masukkan deskripsi refund"
                                            disabled={submitting}
                                        />
                                    </Field>
                                </>
                            )}
                        </div>
                    )}

                    {/* INFORMASI UMUM */}
                    {formData.department_id && (
                        <Field className="md:col-span-2">
                            <EventOrderDescriptionEditor
                                label="Desc Request"
                                value={formData.description}
                                onChange={(description) => updateField("description", description || null)}
                                placeholder="Masukkan deskripsi request"
                                disabled={submitting}
                            />
                        </Field>
                    )}
                </div>

                {formData.department_id && (
                    <EventOrderAttachments
                        files={attachmentEntries}
                        dragging={draggingFiles}
                        onDraggingChange={setDraggingFiles}
                        onAdd={addAttachments}
                        onRemove={removeAttachment}
                    />
                )}
            </AppModal.Section>
        </AppModal>
    );
};

export default CreateEventOrderModal;
