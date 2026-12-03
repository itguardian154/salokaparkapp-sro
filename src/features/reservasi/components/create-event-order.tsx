import type { IrOrderItem, IrOrderItems } from "../hooks/use-ir-order-items";
import { servingTypeOptions as penyajianOptions } from "../utils/ir-package-requests";
import axios from "axios";
import AppModal from "@/components/base-modal";
import SearchablePopover from "@/components/searchable-popover";
import DateRangePicker from "@/components/date-range-picker";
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
import type { LokasiPenyajianRecord } from "@/features/master/lokasi-penyajian/types/lokasi-penyajian";
import type {
    CreateReservasiEventOrder,
    EventOrderAttachment,
    EventOrderLocation,
    EventOrderPackageRequest,
    EventOrderRefund,
    EventOrderServingAllocation,
    EventOrderServingUpdate,
    FoodServingType,
} from "../types/reservasi";
import { isEventOrderRefundEnabled, readEventOrderDescriptions } from "../utils/reservasi";
import { createServingAllocation, getServingAllocations, isValidServingId, IR_DEPARTMENT_ID } from "../utils/ir-serving-locations";
import { getFoodServingTypes } from "../service/reservasi-service";
import IrServingLocationsFields from "./ir-serving-locations-fields";

import { getMasterLokasiPenyajian } from "@/features/master/lokasi-penyajian/service/lokasi-penyajian-service";
import { formatDateTime, formatRupiah } from "@/lib/utils";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { FaSave } from "react-icons/fa";
import {
    FaDatabase,
    FaFilePdf,
    FaPlus,
    FaUpload,
    FaXmark,
} from "react-icons/fa6";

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
    onSearchChange: () => {},
    loading: false,
    error: null,
};

const emptyInvoiceItems: InvoiceItem[] = [];

function matchesIrPackage(order: EventOrderFormData, item: IrOrderItem) {
    return order.product_id != null && order.product_id === item.product_id &&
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

type KuponBelanja = {
    name: string;
    quantity: string;
    pecahan: string;
};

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

const pecahanOptions = [
    { label: "Rp 1.000", value: 1000 },
    { label: "Rp 2.000", value: 2000 },
    { label: "Rp 5.000", value: 5000 },
    { label: "Rp 10.000", value: 10000 },
    { label: "Rp 20.000", value: 20000 },
    { label: "Rp 50.000", value: 50000 },
    { label: "Rp 100.000", value: 100000 },
];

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
    const [otherServingLocations, setOtherServingLocations] =
        useState<Record<number, EventOrderServingAllocation[]>>({});
    const [foodServingTypes, setFoodServingTypes] = useState<FoodServingType[]>([]);
    const [loadingFoodServingTypes, setLoadingFoodServingTypes] = useState(false);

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

    const [lokasiPenyajianOptions, setLokasiPenyajianOptions] =
        useState<LokasiPenyajianRecord[]>([]);

    const [loadingLokasiPenyajian, setLoadingLokasiPenyajian] = useState(false);
    const [locationLoadFailed, setLocationLoadFailed] = useState(false);

    const [kuponBelanja, setKuponBelanja] = useState<KuponBelanja[]>([
        { name: "", quantity: "", pecahan: "" },
    ]);

    // Satu state untuk seluruh file attachment.
    const [attachments, setAttachments] = useState<File[]>([]);

    const [draggingFiles, setDraggingFiles] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const previewUrls = useRef(new Map<File, string>());

    const isIR = formData.department_id === IR_DEPARTMENT_ID;
    const usesServingAllocations = isIR && Array.isArray(formData.serving_locations);
    const foodItems = irItems?.food ?? [];
    const allocationPackages = usesServingAllocations
        ? (irPackageDrafts?.length ? irPackageDrafts : [{ orderIndex: -1, order: formData, selected: true }])
            .map((draft) => {
                const order = draft.selected ? formData : draft.order;
                const locations = draft.selected ? order.serving_locations :
                    otherServingLocations[draft.orderIndex] ?? order.serving_locations;
                const invoiceItem = foodItems.find((item) => matchesIrPackage(order, item)) ??
                    foodItems.find((item) => item.product_id === order.product_id);

                return {
                    ...draft,
                    order,
                    name: invoiceItem?.product_name || order.product_code ||
                        (order.product_id == null ? "-" : `Produk #${order.product_id}`),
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
            time: formData.serving_time ?? "",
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

    const revokePreviewUrls = () => {
        previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
        previewUrls.current.clear();
    };

    const createPreviewUrl = (file: File) => {
        if (!file.type.startsWith("image/")) return;

        if (!previewUrls.current.has(file)) {
            previewUrls.current.set(file, URL.createObjectURL(file));
        }
    };

    // Ambil Master Lokasi Penyajian.
    useEffect(() => {
        if (!open) return;

        const controller = new AbortController();

        const fetchLokasiPenyajian = async () => {
            try {
                setLoadingLokasiPenyajian(true);

                setLocationLoadFailed(false);
                const locations: LokasiPenyajianRecord[] = [];
                let lastPage = 1;

                for (let page = 1; page <= lastPage; page += 1) {
                    const response = await getMasterLokasiPenyajian(
                        { page, per_page: 100 },
                        controller.signal,
                    );
                    locations.push(...response.data.filter((item) => item.is_active));
                    lastPage = response.meta?.last_page ?? 1;
                }

                if (!controller.signal.aborted) setLokasiPenyajianOptions(locations);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLocationLoadFailed(true);
                    console.error(
                        "Gagal mengambil lokasi penyajian:",
                        error,
                    );
                    toast.add({
                        title: "Gagal memuat lokasi penyajian",
                        type: "error",
                    });
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingLokasiPenyajian(false);
                }
            }
        };

        void fetchLokasiPenyajian();

        return () => controller.abort();
    }, [open]);

    useEffect(() => {
        if (!open || servingLocationOnly || !usesServingAllocations) return;

        const controller = new AbortController();
        async function loadFoodServingTypes() {
            setLoadingFoodServingTypes(true);
            try {
                const options = await getFoodServingTypes(controller.signal);
                if (!controller.signal.aborted) setFoodServingTypes(options);
            } catch {
                if (!controller.signal.aborted) {
                    toast.add({ title: "Gagal memuat jenis penyajian", type: "error" });
                }
            } finally {
                if (!controller.signal.aborted) setLoadingFoodServingTypes(false);
            }
        }

        void loadFoodServingTypes();
        return () => controller.abort();
    }, [open, servingLocationOnly, usesServingAllocations]);

    // Inisialisasi form hanya ketika modal dibuka atau data edit berubah.
    useEffect(() => {
        if (!open) return;

        setDateTime(getCurrentDateTime());
        setOtherServingLocations({});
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

            setAttachments(savedFiles);
            savedFiles.forEach(createPreviewUrl);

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
            setAttachments([]);

            setKuponBelanja([
                { name: "", quantity: "", pecahan: "" },
            ]);
        }

        setDraggingFiles(false);
    }, [open, initialData]);

    // Bersihkan preview ketika komponen dilepas.
    useEffect(() => {
        return () => revokePreviewUrls();
    }, []);

    const clearForm = () => {
        setFormData({ ...EMPTY_FORM });
        setOtherServingLocations({});
        setSelectedDepartemen(null);
        setSelectedInvoiceItemId("");
        setSearchDepartemen("");
        setOpenDepartemen(false);
        setKuponBelanja([]);
        setAttachments([]);
        setDraggingFiles(false);

        revokePreviewUrls();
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

    // Tambah atau ganti file baru.
    const addAttachments = (files: FileList | File[]) => {
        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png",
        ];

        const incoming = Array.from(files);

        const validFiles = incoming.filter(
            (file) =>
                allowedTypes.includes(file.type) &&
                file.size <= 5 * 1024 * 1024,
        );

        if (validFiles.length === 0) {
            toast.add({
                title: "Lampiran tidak valid",
                description: "Gunakan PDF, JPG, JPEG, atau PNG dengan ukuran maksimal 5 MB.",
                type: "warning",
            });
            return;
        }

        const selectedFile = validFiles[0];

        // Hapus preview file sebelumnya.
        attachments.forEach((file) => {
            const preview = previewUrls.current.get(file);

            if (preview) URL.revokeObjectURL(preview);

            previewUrls.current.delete(file);
        });

        createPreviewUrl(selectedFile);
        setAttachments([selectedFile]);

        if (incoming.length > 1) {
            toast.add({
                title: "Hanya satu lampiran yang dapat ditambahkan",
                description: "File pertama yang memenuhi syarat akan digunakan.",
                type: "warning",
            });
        }
    };

    const removeAttachment = (file: File) => {
        const previewUrl = previewUrls.current.get(file);

        if (previewUrl) URL.revokeObjectURL(previewUrl);

        previewUrls.current.delete(file);

        setAttachments((current) =>
            current.filter((item) => item !== file),
        );
    };

    const formatFileSize = (size: number) =>
        size >= 1024 * 1024
            ? `${(size / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(size / 1024))} KB`;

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
            (item.selected || otherServingLocations[item.orderIndex] !== undefined) &&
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
            (item.selected || otherServingLocations[item.orderIndex] !== undefined) &&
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
            refund_amount: isFA ? (isRefund ? formData.refund_amount ?? 0 : 0) : undefined,
            refund_description: isFA
                ? (isRefund ? formData.refund_description?.trim() || null : null)
                : undefined,
            refund_bank_name: isFA ? (isRefund ? formData.refund_bank_name?.trim() || null : null) : undefined,
            refund_bank_branch: isFA ? (isRefund ? formData.refund_bank_branch?.trim() || null : null) : undefined,
            refund_account_number: isFA ? (isRefund ? formData.refund_account_number?.trim() || null : null) : undefined,
            refund_account_name: isFA ? (isRefund ? formData.refund_account_name?.trim() || null : null) : undefined,
            refund_account_phone: isFA ? (isRefund ? formData.refund_account_phone?.trim() || null : null) : undefined,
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
            const servingUpdates = allocationPackages.flatMap((item) =>
                !item.selected && otherServingLocations[item.orderIndex] !== undefined
                    ? [{
                        orderIndex: item.orderIndex,
                        servingLocations: getServingAllocations(item.locations, item.order.quantity),
                    }]
                    : [],
            );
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
    const servingLocationField = (
        <Field>
            <FieldLabel>Tempat Penyajian</FieldLabel>
            <Select
                value={formData.location_id === null ? "none" : String(formData.location_id)}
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
                disabled={servingLocationOnly && (submitting || loadingLokasiPenyajian || locationLoadFailed)}
            >
                <SelectTrigger>
                    <SelectValue>
                        {selectedLocation?.name || formData.serving_location ||
                            (loadingLokasiPenyajian ? "Memuat lokasi..." : "Pilih tempat penyajian")}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent>
                    {servingLocationOnly && <SelectItem value="none">Tanpa lokasi</SelectItem>}
                    {servingLocationOnly && savedLocationId != null &&
                        !lokasiPenyajianOptions.some((item) => item.id === savedLocationId) && (
                            <SelectItem value={String(savedLocationId)}>
                                {savedLocationName || `Lokasi #${savedLocationId}`}
                            </SelectItem>
                        )}
                    {lokasiPenyajianOptions.map((item) => (
                        <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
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
            <AppModal open={open} onClose={handleClose} title="Edit Event Order" icon={<FaDatabase />} footer={footer} className="max-w-lg">
                <AppModal.Section title="Lokasi Penyajian" showHeader={false}>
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
        >
            <AppModal.Section title="Event Order" showHeader={false}>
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
                                        <fieldset key={key} className="grid gap-4 border-t pt-3 md:grid-cols-2">
                                            <legend className="pr-2 text-sm font-semibold">Paket {index + 1}</legend>
                                            <Field className="md:col-span-2">
                                                <FieldLabel>Nama Paket</FieldLabel>
                                                <Input value={name} readOnly />
                                            </Field>
                                            <Field>
                                                <FieldLabel>Jumlah Pax</FieldLabel>
                                                <Input value={formatRupiah(quantity, false)} readOnly />
                                            </Field>
                                            <Field>
                                                <FieldLabel>Harga</FieldLabel>
                                                <Input value={formatRupiah(unitPrice)} readOnly />
                                            </Field>
                                            <Field className="md:col-span-2">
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
                                                    loading={loadingLokasiPenyajian}
                                                    servingTypes={foodServingTypes}
                                                    loadingServingTypes={loadingFoodServingTypes}
                                                    onChange={(allocations) => {
                                                        if (draft.selected) {
                                                            updateField("serving_locations", allocations);
                                                        } else {
                                                            setOtherServingLocations((current) => ({ ...current, [draft.orderIndex]: allocations }));
                                                        }
                                                    }}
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
                                            <fieldset key={item.id} className="border-t pt-3">
                                                <legend className="pr-2 text-sm font-semibold">Paket {index + 1}</legend>
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <div className="grid gap-3">
                                                        <Field>
                                                            <FieldLabel>Paket</FieldLabel>
                                                            <Input value={item.product_name} readOnly />
                                                        </Field>
                                                        <Field>
                                                            <FieldLabel>Jumlah Pax</FieldLabel>
                                                            <Input value={formatRupiah(item.quantity, false)} readOnly />
                                                        </Field>
                                                        <Field>
                                                            <FieldLabel>Harga</FieldLabel>
                                                            <Input value={formatRupiah(item.unit_price)} readOnly />
                                                        </Field>
                                                    </div>
                                                    <div className="grid gap-3">
                                                        <Field>
                                                            <FieldLabel>Penyajian</FieldLabel>
                                                            <Select
                                                                value={request.servingType}
                                                                onValueChange={(value) => updatePackageRequest(request, { servingType: value ?? "" })}
                                                            >
                                                                <SelectTrigger><SelectValue placeholder="Pilih penyajian" /></SelectTrigger>
                                                                <SelectContent>
                                                                    {penyajianOptions.map((option) => (
                                                                        <SelectItem key={option} value={option}>{option}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </Field>
                                                        <Field>
                                                            <FieldLabel htmlFor={`serving-time-${item.id}`}>Jam Penyajian</FieldLabel>
                                                            <Input
                                                                id={`serving-time-${item.id}`}
                                                                type="time"
                                                                value={request.time}
                                                                onChange={(event) => updatePackageRequest(request, { time: event.target.value })}
                                                            />
                                                        </Field>
                                                        <Field>
                                                            <FieldLabel>Tempat Penyajian</FieldLabel>
                                                            <Select
                                                                value={request.locationId === null ? "none" : String(request.locationId)}
                                                                onValueChange={(value) => {
                                                                    const location = lokasiPenyajianOptions.find((option) => String(option.id) === value);
                                                                    updatePackageRequest(request, {
                                                                        locationId: location?.id ?? null,
                                                                        locationName: location?.name ?? "",
                                                                    });
                                                                }}
                                                            >
                                                                <SelectTrigger>
                                                                    <SelectValue>{request.locationName || (loadingLokasiPenyajian ? "Memuat lokasi..." : "Pilih tempat penyajian")}</SelectValue>
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="none">Tanpa lokasi</SelectItem>
                                                                    {lokasiPenyajianOptions.map((location) => (
                                                                        <SelectItem key={location.id} value={String(location.id)}>{location.name}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </Field>
                                                    </div>
                                                    <Field className="sm:col-span-2">
                                                        <FieldLabel htmlFor={`package-request-${item.id}`}>Detail Menu</FieldLabel>
                                                        <Textarea
                                                            id={`package-request-${item.id}`}
                                                            value={request.description}
                                                            onChange={(event) => updatePackageRequest(request, { description: event.target.value })}
                                                            rows={2}
                                                        />
                                                    </Field>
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
                                    <FieldLabel>Penyajian</FieldLabel>
                                    <Select
                                        value={formData.serving_type ?? ""}
                                        onValueChange={(value) =>
                                            updateField("serving_type", value || null)
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Pilih penyajian" />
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
                                <Field>
                                    <FieldLabel>Jumlah Pax</FieldLabel>
                                    <Input
                                        type="number"
                                        min="0"
                                        value={foodInvoiceItem?.quantity ?? formData.quantity ?? ""}
                                        readOnly
                                        placeholder="Auto fill"
                                        className="bg-slate-100"
                                    />
                                </Field>
                            )}

                            {!usesServingAllocations && !hasFoodPackages && (
                                <Field>
                                    <FieldLabel>Jam Penyajian</FieldLabel>
                                    <Input
                                        type="time"
                                        value={formData.serving_time ?? ""}
                                        onChange={(event) =>
                                            updateField("serving_time", event.target.value || null)
                                        }
                                    />
                                </Field>
                            )}

                            {!usesServingAllocations && !hasFoodPackages && (
                                <Field>
                                    <FieldLabel>Harga</FieldLabel>
                                    <Input
                                        value={formatRupiah(foodInvoiceItem?.unit_price ?? formData.unit_price)}
                                        readOnly
                                        placeholder="Auto fill"
                                        className="bg-slate-100"
                                    />
                                </Field>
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
                                        <fieldset key={item.id} className="grid gap-3 border-t pt-3 sm:grid-cols-2">
                                            <legend className="pr-2 text-sm font-medium">Barang {index + 1}</legend>
                                            <Field className="sm:col-span-2">
                                                <FieldLabel>Nama Barang</FieldLabel>
                                                <Input value={item.product_name} readOnly />
                                            </Field>
                                            <Field>
                                                <FieldLabel>Jumlah</FieldLabel>
                                                <Input value={formatRupiah(item.quantity, false)} readOnly />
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

                            <Field>
                                <FieldLabel>Kupon Makan</FieldLabel>
                                <Input
                                    type="number"
                                    min="0"
                                    value={formData.meal_voucher ?? ""}
                                    onChange={(event) =>
                                        updateField(
                                            "meal_voucher",
                                            event.target.value ? Number(event.target.value) : null,
                                        )
                                    }
                                    placeholder="Masukkan jumlah"
                                />
                            </Field>

                            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/30 md:col-span-2">
                                <div className="mb-4 flex items-center justify-between gap-2">
                                    <FieldLabel className="!mb-0">
                                        Kupon Belanja
                                    </FieldLabel>
                                    <Button
                                        type="button"
                                        variant="primer"
                                        size="sm"
                                        onClick={handleAddKuponBelanja}
                                    >
                                        <FaPlus />
                                        Tambah
                                    </Button>
                                </div>

                                <div className="space-y-3">
                                    {kuponBelanja.map((item, index) => (
                                        <div
                                            key={index}
                                            className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_1fr_auto]"
                                        >
                                            <Field>
                                                <FieldLabel>Nama Voucher</FieldLabel>
                                                <Input
                                                    placeholder="Masukkan nama voucher"
                                                    value={item.name}
                                                    onChange={(event) =>
                                                        handleChangeKuponBelanja(index, "name", event.target.value)
                                                    }
                                                />
                                            </Field>

                                            <Field>
                                                <FieldLabel>Jumlah</FieldLabel>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    value={item.quantity}
                                                    onChange={(event) =>
                                                        handleChangeKuponBelanja(index, "quantity", event.target.value)
                                                    }
                                                    placeholder="Jumlah"
                                                />
                                            </Field>

                                            <Field>
                                                <FieldLabel>Pecahan</FieldLabel>
                                                <Select
                                                    value={item.pecahan}
                                                    onValueChange={(value) =>
                                                        handleChangeKuponBelanja(index, "pecahan", value ?? "")
                                                    }
                                                >
                                                    <SelectTrigger className="w-full">
                                                        <SelectValue placeholder="Pilih pecahan" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {pecahanOptions.map((option) => (
                                                            <SelectItem
                                                                key={option.value}
                                                                value={String(option.value)}
                                                            >
                                                                {option.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </Field>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                disabled={kuponBelanja.length === 1}
                                                onClick={() => handleDeleteKuponBelanja(index)}
                                                className="h-10 w-10 text-red-500"
                                            >
                                                <FaXmark />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>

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
                                            inputMode="numeric"
                                            placeholder="Rp 0"
                                            value={formData.refund_amount ? formatRupiah(formData.refund_amount) : ""}
                                            onChange={(event) => {
                                                const digits = event.target.value.replace(/\D/g, "");
                                                const amount = Number(digits);
                                                updateField(
                                                    "refund_amount",
                                                    Number.isSafeInteger(amount) ? amount : formData.refund_amount,
                                                );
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
                                            value={formData.refund_account_number ?? ""}
                                            onChange={(event) =>
                                                updateField("refund_account_number", event.target.value)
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
                                            type="tel"
                                            value={formData.refund_account_phone ?? ""}
                                            onChange={(event) =>
                                                updateField("refund_account_phone", event.target.value)
                                            }
                                        />
                                    </Field>

                                    <Field className="md:col-span-2">
                                        <FieldLabel htmlFor="event-order-refund-description">
                                            Deskripsi Refund
                                        </FieldLabel>
                                        <Textarea
                                            id="event-order-refund-description"
                                            value={formData.refund_description ?? ""}
                                            onChange={(event) =>
                                                updateField("refund_description", event.target.value)
                                            }
                                            placeholder="Masukkan deskripsi refund"
                                            rows={3}
                                        />
                                    </Field>
                                </>
                            )}
                        </div>
                    )}

                    {/* INFORMASI UMUM */}
                    {formData.department_id && (
                        <Field className="md:col-span-2">
                            <FieldLabel htmlFor="event-order-request-description">Desc Request</FieldLabel>
                            <Textarea
                                id="event-order-request-description"
                                value={formData.description ?? ""}
                                onChange={(event) =>
                                    updateField("description", event.target.value || null)
                                }
                                placeholder="Masukkan deskripsi request"
                            />
                        </Field>
                    )}
                </div>

                {/* LAMPIRAN */}
                {formData.department_id && (
                    <Field className="mt-5">
                        <FieldLabel>Referensi / Lampiran</FieldLabel>

                        <Input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                            className="sr-only"
                            onChange={(event) => {
                                if (event.target.files) {
                                    addAttachments(event.target.files);
                                }

                                event.target.value = "";
                            }}
                        />

                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(event) => {
                                event.preventDefault();
                                setDraggingFiles(true);
                            }}
                            onDragLeave={() => setDraggingFiles(false)}
                            onDrop={(event) => {
                                event.preventDefault();
                                setDraggingFiles(false);
                                addAttachments(event.dataTransfer.files);
                            }}
                            className={`flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-3 text-center ${
                                draggingFiles
                                    ? "border-blue-500 bg-blue-50"
                                    : "border-blue-200 hover:bg-blue-50/50 dark:border-slate-600"
                            }`}
                        >
                            <FaUpload className="text-lg text-blue-600" />
                            <span className="text-sm font-medium">
                                Drag & drop file di sini
                            </span>
                            <span className="text-xs text-slate-500">
                                PDF, JPG, JPEG, PNG (Maksimal 5 MB)
                            </span>
                        </button>

                        {/* FILE ATTACHMENT */}
                        {attachments.map((file) => {
                            const previewUrl =
                                previewUrls.current.get(file) ?? null;

                            return (
                                <div
                                    key={`${file.name}-${file.size}-${file.lastModified}`}
                                    className="flex items-center gap-3 rounded-lg border p-2"
                                >
                                    {previewUrl ? (
                                        <img
                                            src={previewUrl}
                                            alt={file.name}
                                            className="h-10 w-10 rounded-md object-cover"
                                        />
                                    ) : (
                                        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-red-50 text-red-500">
                                            <FaFilePdf />
                                        </span>
                                    )}

                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-medium">
                                            {file.name}
                                        </span>
                                        <span className="text-xs text-slate-500">
                                            {formatFileSize(file.size)}
                                        </span>
                                    </span>

                                    <button
                                        type="button"
                                        aria-label={`Hapus file ${file.name}`}
                                        onClick={() => removeAttachment(file)}
                                        className="rounded-md p-2 text-slate-500 hover:text-red-600"
                                    >
                                        <FaXmark />
                                    </button>
                                </div>
                            );
                        })}
                    </Field>
                )}
            </AppModal.Section>
        </AppModal>
    );
};

export default CreateEventOrderModal;
