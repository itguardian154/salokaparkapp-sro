import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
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

import {
    createArrivalDaySettlement,
    getInvoiceSettlementPaymentMethods,
} from "@/features/invoice/service/invoice-service";

import type {
    ArrivalDaySettlementPayload,
    InvoiceSettlementPaymentMethod,
} from "@/features/invoice/types/invoice";

import { getInvoiceErrorMessage } from "@/features/invoice/utils/invoice-error";
import { toLocalDateString } from "@/features/invoice/utils/invoice-form-utils";

import {
    formatRupiah,
    formatRupiahInput,
    parseRupiahInput,
} from "@/lib/utils";

import { HandCoins, Loader2 } from "lucide-react";

import {
    useEffect,
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

// ==============================
// TYPES
// ==============================

type Props = {
    invoiceId: number;
    remainingAmount: number;
    onClose: () => void;
    onSaved: () => Promise<void>;
};

type PaymentMethodResult = {
    methods: InvoiceSettlementPaymentMethod[];
    error?: string;
};

// ==============================
// HELPERS
// ==============================

function paymentMethodLabel(
    method: InvoiceSettlementPaymentMethod,
): string {
    return method.account_number
        ? `${method.name} · ${method.account_number}`
        : method.name;
}

// ==============================
// MAIN COMPONENT
// ==============================

export default function PelunasanReservasiModal({
    invoiceId,
    remainingAmount,
    onClose,
    onSaved,
}: Props) {
    const formId = useId();

    // ==============================
    // FORM STATE
    // ==============================

    const paymentType: ArrivalDaySettlementPayload["payment_type"] =
        "bukti_bayar";

    const [paymentMethodId, setPaymentMethodId] =
        useState("");

    const [amount, setAmount] = useState(
        String(remainingAmount),
    );

    const [depositNumber, setDepositNumber] =
        useState("");

    const [accountHolderName, setAccountHolderName] =
        useState("");

    const [fromBank, setFromBank] = useState("");

    const [notes, setNotes] = useState("");

    // ==============================
    // REQUEST STATE
    // ==============================

    const [methodsResult, setMethodsResult] =
        useState<PaymentMethodResult>();

    const [loadAttempt, setLoadAttempt] = useState(0);

    const [submitting, setSubmitting] = useState(false);

    const [paymentSaved, setPaymentSaved] = useState(false);

    const lifecycle = useRef<AbortController | null>(
        null,
    );

    const requestLock = useRef(false);

    const paymentSavedRef = useRef(false);

    // ==============================
    // FETCH PAYMENT METHODS
    // ==============================

    useEffect(() => {
        const controller = new AbortController();

        lifecycle.current = controller;

        async function loadMethods() {
            try {
                const methods =
                    await getInvoiceSettlementPaymentMethods(
                        controller.signal,
                    );

                if (controller.signal.aborted) return;

                setMethodsResult({ methods });

                if (methods.length === 0) {
                    toast.add({
                        title: "Belum ada metode pembayaran aktif.",
                        type: "error",
                    });
                }
            } catch (error) {
                if (controller.signal.aborted) return;

                const message = getInvoiceErrorMessage(
                    error,
                    "Gagal memuat metode pembayaran.",
                );

                setMethodsResult({
                    methods: [],
                    error: message,
                });

                toast.add({
                    title: message,
                    type: "error",
                });
            }
        }

        void loadMethods();

        return () => controller.abort();
    }, [loadAttempt]);

    // ==============================
    // PAYMENT METHOD
    // ==============================

    const selectedMethod = methodsResult?.methods.find(
        ({ id }) => String(id) === paymentMethodId,
    );

    const methodType = (
        selectedMethod?.type || selectedMethod?.name
    )
        ?.trim()
        .toLowerCase();

    const isDeposit = methodType === "deposit";

    const isTransfer =
        methodType === "transfer" ||
        methodType === "bank_transfer";

    const showBankFields = Boolean(
        selectedMethod &&
            !isDeposit &&
            methodType !== "cash" &&
            methodType !== "tunai",
    );

    const formDisabled = submitting || paymentSaved;

    // ==============================
    // CLOSE MODAL
    // ==============================

    function handleClose() {
        if (!requestLock.current) {
            onClose();
        }
    }

    // ==============================
    // RETRY PAYMENT METHODS
    // ==============================

    function handleRetryMethods() {
        if (requestLock.current || paymentSavedRef.current) {
            return;
        }

        setMethodsResult(undefined);
        setPaymentMethodId("");
        setLoadAttempt((attempt) => attempt + 1);
    }

    // ==============================
    // REFRESH PAYMENT DATA
    // ==============================

    async function handleRefreshPayment(
        signal: AbortSignal,
    ) {
        try {
            await onSaved();
        } catch {
            if (!signal.aborted) {
                toast.add({
                    title: "Pembayaran tersimpan, tetapi gagal memuat ulang data.",
                    type: "error",
                });
            }
        }
    }

    // ==============================
    // SUBMIT PAYMENT
    // ==============================

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        const signal = lifecycle.current?.signal;

        if (
            requestLock.current ||
            !signal ||
            signal.aborted
        ) {
            return;
        }

        // Jika pembayaran sudah berhasil,
        // hanya lakukan refresh tanpa submit ulang.

        if (paymentSavedRef.current) {
            requestLock.current = true;
            setSubmitting(true);

            try {
                await handleRefreshPayment(signal);
            } finally {
                requestLock.current = false;

                if (!signal.aborted) {
                    setSubmitting(false);
                }
            }

            return;
        }

        const paymentAmount = Number(amount);

        const formattedPaymentDate = toLocalDateString(new Date());

        // ==============================
        // VALIDATION
        // ==============================

        if (!formattedPaymentDate) {
            toast.add({
                title: "Gagal menentukan tanggal pembayaran.",
                type: "error",
            });

            return;
        }

        if (!methodsResult) {
            toast.add({
                title: "Metode pembayaran masih dimuat.",
                type: "error",
            });

            return;
        }

        if (!selectedMethod) {
            toast.add({
                title: "Metode pembayaran wajib dipilih.",
                type: "error",
            });

            return;
        }

        if (
            !Number.isFinite(paymentAmount) ||
            paymentAmount <= 0
        ) {
            toast.add({
                title: "Nominal pembayaran harus lebih dari Rp0.",
                type: "error",
            });

            return;
        }

        if (!Number.isFinite(remainingAmount)) {
            toast.add({
                title: "Sisa pembayaran tidak valid.",
                type: "error",
            });

            return;
        }

        if (paymentAmount > remainingAmount) {
            toast.add({
                title: `Nominal pembayaran tidak boleh melebihi ${formatRupiah(
                    remainingAmount,
                )}.`,
                type: "error",
            });

            return;
        }

        if (isDeposit && !depositNumber.trim()) {
            toast.add({
                title: "Nomor deposit wajib diisi.",
                type: "error",
            });

            return;
        }

        if (isTransfer && !accountHolderName.trim()) {
            toast.add({
                title: "Nama pemilik rekening wajib diisi.",
                type: "error",
            });

            return;
        }

        if (isTransfer && !fromBank.trim()) {
            toast.add({
                title: "Bank asal wajib diisi.",
                type: "error",
            });

            return;
        }

        // ==============================
        // REQUEST PAYLOAD
        // ==============================

        const payload: ArrivalDaySettlementPayload = {
            payment_date: formattedPaymentDate,
            payment_type: paymentType,
            amount: paymentAmount,
            payment_method_id: selectedMethod.id,

            deposit_number: isDeposit
                ? depositNumber.trim()
                : null,

            account_holder_name: showBankFields
                ? accountHolderName.trim() || null
                : null,

            from_bank: showBankFields
                ? fromBank.trim() || null
                : null,

            notes: notes.trim() || null,
        };

        requestLock.current = true;

        setSubmitting(true);

        try {
            // ==============================
            // SAVE PAYMENT
            // ==============================

            try {
                await createArrivalDaySettlement(
                    invoiceId,
                    payload,
                );
            } catch (error) {
                if (!signal.aborted) {
                    toast.add({
                        title: getInvoiceErrorMessage(
                            error,
                            "Pelunasan gagal disimpan.",
                        ),
                        type: "error",
                    });
                }

                return;
            }

            paymentSavedRef.current = true;

            if (!signal.aborted) {
                setPaymentSaved(true);
            }

            toast.add({
                title: "Pembayaran berhasil disimpan.",
                type: "success",
            });

            // ==============================
            // REFRESH DATA
            // ==============================

            if (!signal.aborted) {
                await handleRefreshPayment(signal);
            }
        } finally {
            requestLock.current = false;

            if (!signal.aborted) {
                setSubmitting(false);
            }
        }
    }

    // ==============================
    // RENDER
    // ==============================

    return (
        <AppModal
            open
            onClose={handleClose}
            title="Pelunasan Reservasi"
            icon={
                <HandCoins
                    size={18}
                    aria-hidden="true"
                />
            }
            className="sm:max-w-2xl"
            footer={
                <div className="flex flex-wrap justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleClose}
                        disabled={submitting}
                    >
                        {paymentSaved ? "Tutup" : "Batal"}
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        variant="primer"
                        className="gap-2"
                        disabled={submitting}
                    >
                        {submitting && (
                            <Loader2
                                size={16}
                                className="animate-spin"
                                aria-hidden="true"
                            />
                        )}

                        {submitting
                            ? paymentSaved
                                ? "Memuat Ulang..."
                                : "Menyimpan..."
                            : paymentSaved
                              ? "Muat Ulang Pembayaran"
                              : "Simpan Pembayaran"}
                    </Button>
                </div>
            }
        >
            <form
                id={formId}
                onSubmit={handleSubmit}
                aria-busy={submitting}
                className="space-y-5"
                noValidate
            >
                {/* KURANG BAYAR START */}

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background px-4 py-3">
                    <span className="text-sm text-muted-foreground">
                        Kurang Bayar
                    </span>

                    <span className="text-lg font-bold text-amber-700 tabular-nums dark:text-amber-300">
                        {formatRupiah(remainingAmount)}
                    </span>
                </div>

                {/* KURANG BAYAR END */}

                <fieldset
                    className="grid min-w-0 gap-4 sm:grid-cols-2"
                    disabled={formDisabled}
                >
                    {/* METODE PEMBAYARAN START */}

                    <Field className="sm:col-span-2">
                        <FieldLabel
                            htmlFor={`${formId}-method`}
                        >
                            Metode Pembayaran
                        </FieldLabel>

                        <Select
                            value={paymentMethodId || null}
                            onValueChange={(value) =>
                                setPaymentMethodId(
                                    value ?? "",
                                )
                            }
                            disabled={
                                formDisabled ||
                                !methodsResult?.methods.length
                            }
                            required
                        >
                            <SelectTrigger
                                id={`${formId}-method`}
                            >
                                <SelectValue
                                    className="block min-w-0 truncate"
                                    placeholder={
                                        !methodsResult
                                            ? "Memuat metode..."
                                            : methodsResult.error
                                              ? "Gagal memuat metode"
                                              : methodsResult.methods.length === 0
                                                ? "Metode tidak tersedia"
                                                : "Pilih metode pembayaran"
                                    }
                                >
                                    {selectedMethod &&
                                        paymentMethodLabel(
                                            selectedMethod,
                                        )}
                                </SelectValue>
                            </SelectTrigger>

                            <SelectContent
                                alignItemWithTrigger={false}
                            >
                                {methodsResult?.methods.map(
                                    (method) => (
                                        <SelectItem
                                            key={method.id}
                                            value={String(
                                                method.id,
                                            )}
                                        >
                                            {paymentMethodLabel(
                                                method,
                                            )}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectContent>
                        </Select>

                        {methodsResult &&
                            methodsResult.methods.length === 0 && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="w-fit"
                                    onClick={handleRetryMethods}
                                    disabled={formDisabled}
                                >
                                    Muat Ulang
                                </Button>
                            )}
                    </Field>

                    {/* METODE PEMBAYARAN END */}

                    {/* NOMINAL PEMBAYARAN START */}

                    <Field className="sm:col-span-2">
                        <FieldLabel
                            htmlFor={`${formId}-amount`}
                        >
                            Nominal Pembayaran
                        </FieldLabel>

                        <Input
                            id={`${formId}-amount`}
                            inputMode="decimal"
                            value={formatRupiahInput(amount)}
                            onChange={(event) => {
                                const value = parseRupiahInput(
                                    event.target.value,
                                );

                                if (value !== null) {
                                    setAmount(value);
                                }
                            }}
                            placeholder="Masukkan nominal pembayaran"
                            disabled={formDisabled}
                            required
                        />
                    </Field>

                    {/* NOMINAL PEMBAYARAN END */}

                    {/* NOMOR DEPOSIT START */}

                    {isDeposit && (
                        <Field className="sm:col-span-2">
                            <FieldLabel
                                htmlFor={`${formId}-deposit`}
                            >
                                Nomor Deposit
                            </FieldLabel>

                            <Input
                                id={`${formId}-deposit`}
                                value={depositNumber}
                                onChange={(event) =>
                                    setDepositNumber(
                                        event.target.value,
                                    )
                                }
                                placeholder="Masukkan nomor deposit"
                                disabled={formDisabled}
                                required
                            />
                        </Field>
                    )}

                    {/* NOMOR DEPOSIT END */}

                    {/* INFORMASI REKENING START */}

                    {showBankFields && (
                        <>
                            <Field>
                                <FieldLabel
                                    htmlFor={`${formId}-holder`}
                                >
                                    Atas Nama Rekening
                                </FieldLabel>

                                <Input
                                    id={`${formId}-holder`}
                                    value={accountHolderName}
                                    onChange={(event) =>
                                        setAccountHolderName(
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Nama pemilik rekening"
                                    disabled={formDisabled}
                                    required={isTransfer}
                                />
                            </Field>

                            <Field>
                                <FieldLabel
                                    htmlFor={`${formId}-bank`}
                                >
                                    Bank Asal
                                </FieldLabel>

                                <Input
                                    id={`${formId}-bank`}
                                    value={fromBank}
                                    onChange={(event) =>
                                        setFromBank(
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Masukkan nama bank"
                                    disabled={formDisabled}
                                    required={isTransfer}
                                />
                            </Field>
                        </>
                    )}

                    {/* INFORMASI REKENING END */}

                    {/* CATATAN START */}

                    <Field className="sm:col-span-2">
                        <FieldLabel
                            htmlFor={`${formId}-notes`}
                        >
                            Catatan
                        </FieldLabel>

                        <Textarea
                            id={`${formId}-notes`}
                            value={notes}
                            onChange={(event) =>
                                setNotes(event.target.value)
                            }
                            placeholder="Masukkan catatan pembayaran (opsional)"
                            className="min-h-24 resize-y"
                            rows={3}
                            disabled={formDisabled}
                        />
                    </Field>

                    {/* CATATAN END */}
                </fieldset>
            </form>
        </AppModal>
    );
}