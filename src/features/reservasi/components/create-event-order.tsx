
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
    EventOrderRefund,
} from "../types/reservasi";
import { isEventOrderRefundEnabled } from "../utils/reservasi";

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
};

type EventOrderInitialData = Omit<
    EventOrderFormData,
    "is_refund" | "sub_department_id" | "attachments"
> & Pick<EventOrderRefund, "is_refund"> & {
    sub_department_id: string | number | null;
    location?: EventOrderLocation | null;
    attachments?: (string | File | EventOrderAttachment)[] | null;
};

type CreateEventOrderModalProps = {
    open: boolean;
    onClose: () => void;
    onSubmit: (
        payload: EventOrderFormData,
        attachments: File[],
    ) => Promise<void>;
    initialData?: EventOrderInitialData | null;
    departemenOptions: DepartemenOptions;
    invoiceItems: InvoiceItem[];
    submitting?: boolean;
};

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

const penyajianOptions = [
    "Box",
    "Buffet",
    "Family Style",
    "Platter",
];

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

const CreateEventOrderModal = ({
    open,
    onClose,
    onSubmit,
    submitting = false,
    initialData,
    departemenOptions,
    invoiceItems,
}: CreateEventOrderModalProps) => {
    const {
        items: departemen,
        search: searchDepartemen,
        onSearchChange: setSearchDepartemen,
        loading: loadingDepartemen,
        error: departemenError,
    } = departemenOptions;

    const [formData, setFormData] =
        useState<CreateReservasiEventOrder>(EMPTY_FORM);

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

    const [loadingLokasiPenyajian, setLoadingLokasiPenyajian] =
        useState(false);

    const [kuponBelanja, setKuponBelanja] = useState<KuponBelanja[]>([
        { name: "", quantity: "", pecahan: "" },
    ]);

    // Satu state untuk seluruh file attachment.
    const [attachments, setAttachments] = useState<File[]>([]);

    const [draggingFiles, setDraggingFiles] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const previewUrls = useRef(new Map<File, string>());

    const isIR = formData.department_id === "DP005";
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

                const response = await getMasterLokasiPenyajian(
                    { page: 1, per_page: 100 },
                    controller.signal,
                );

                if (!controller.signal.aborted) {
                    setLokasiPenyajianOptions(
                        response.data.filter((item) => item.is_active),
                    );
                }
            } catch (error) {
                if (!controller.signal.aborted) {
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

    // Inisialisasi form hanya ketika modal dibuka atau data edit berubah.
    useEffect(() => {
        if (!open) return;

        setDateTime(getCurrentDateTime());

        if (initialData) {
            const { location, ...savedOrder } = initialData;
            const savedFiles = (initialData.attachments ?? []).filter(
                (item): item is File => item instanceof File,
            );

            setFormData({
                ...EMPTY_FORM,
                ...savedOrder,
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

    const handleSelectInvoiceItem = (itemId: string | null) => {
        if (!itemId) {
            setSelectedInvoiceItemId("");
            return;
        }

        const item = invoiceItems.find(
            (item) => String(item.id) === itemId,
        );

        if (!item) return;

        const quantity = Number(item.quantity) || 0;
        const unitPrice = Number(item.unit_price) || 0;
        const totalPrice = Number(item.subtotal) || quantity * unitPrice;

        setSelectedInvoiceItemId(itemId);

        setFormData((current) => ({
            ...current,
            product_id: item.product_id,
            product_code: null,
            product_description:
                item.product_description ?? item.product_name ?? null,
            quantity,
            unit_price: unitPrice,
            total_price: totalPrice,
        }));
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

        const isRefund = isFA && formData.is_refund === 1;
        const payload: EventOrderFormData = {
            ...formData,
            is_refund: isFA ? formData.is_refund ?? 0 : undefined,
            refund_amount: isFA ? (isRefund ? formData.refund_amount ?? 0 : 0) : undefined,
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
            await onSubmit(payload, attachments);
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

    return (
        <AppModal
            open={open}
            onClose={handleClose}
            title={isEdit ? "Edit Event Order" : "Create Event Order"}
            icon={<FaDatabase />}
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleClose}
                        disabled={submitting}
                    >
                        Batal
                    </Button>

                    <Button
                        type="button"
                        variant="primer"
                        onClick={() => void handleSubmit()}
                        disabled={submitting || !formData.department_id}
                    >
                        <FaSave size={14} />
                        {submitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </div>
            }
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

                            <Field>
                                <FieldLabel>Paket</FieldLabel>
                                <Select
                                    value={selectedInvoiceItemId}
                                    onValueChange={handleSelectInvoiceItem}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Pilih paket dari invoice" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {invoiceItems.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={String(item.id)}
                                            >
                                                {item.product_description ?? item.product_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>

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

                            <Field>
                                <FieldLabel>Jumlah Pax</FieldLabel>
                                <Input
                                    type="number"
                                    min="0"
                                    value={formData.quantity ?? ""}
                                    readOnly
                                    placeholder="Auto fill"
                                    className="bg-slate-100"
                                />
                            </Field>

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

                            <Field>
                                <FieldLabel>Harga</FieldLabel>
                                <Input
                                    value={formatRupiah(Number(formData.unit_price) || 0)}
                                    readOnly
                                    placeholder="Auto fill"
                                    className="bg-slate-100"
                                />
                            </Field>

                            <Field>
                                <FieldLabel>Tempat Penyajian</FieldLabel>
                                <Select
                                    value={formData.location_id}
                                    onValueChange={(locationId) => {
                                        const location = lokasiPenyajianOptions.find((item) => item.id === locationId);
                                        setFormData((current) => ({
                                            ...current,
                                            location_id: location?.id ?? null,
                                            serving_location: location?.name ?? null,
                                        }));
                                    }}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue
                                            placeholder={
                                                loadingLokasiPenyajian
                                                    ? "Memuat lokasi..."
                                                    : "Pilih tempat penyajian"
                                            }
                                        >
                                            {selectedLocation?.name || formData.serving_location || undefined}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {lokasiPenyajianOptions.map((item) => (
                                            <SelectItem key={item.id} value={item.id}>
                                                {item.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>

                            <Field className="md:col-span-2">
                                <FieldLabel>Detail Menu</FieldLabel>
                                <Textarea
                                    value={formData.product_description ?? ""}
                                    readOnly
                                    placeholder="Auto fill"
                                    className="bg-slate-100"
                                />
                            </Field>

                            <div className="border-t pt-4 md:col-span-2">
                                <h3 className="font-semibold text-slate-700 dark:text-slate-200">
                                    Retail & Merchandise
                                </h3>
                            </div>

                            <Field>
                                <FieldLabel>Nama Barang</FieldLabel>
                                <Input
                                    value={formData.product_description ?? ""}
                                    readOnly
                                    placeholder="Auto fill"
                                    className="bg-slate-100"
                                />
                            </Field>

                            <Field>
                                <FieldLabel>Jumlah</FieldLabel>
                                <Input
                                    value={formData.quantity ?? ""}
                                    readOnly
                                    placeholder="Auto fill"
                                    className="bg-slate-100"
                                />
                            </Field>

                            <Field>
                                <FieldLabel>Harga</FieldLabel>
                                <Input
                                    value={formatRupiah(Number(formData.unit_price) || 0)}
                                    readOnly
                                    placeholder="Auto fill"
                                    className="bg-slate-100"
                                />
                            </Field>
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
                                </>
                            )}
                        </div>
                    )}

                    {/* INFORMASI UMUM */}
                    {formData.department_id && (
                        <Field className="md:col-span-2">
                            <FieldLabel>Desc Request</FieldLabel>
                            <Textarea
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
