import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import SearchablePopover from "@/components/searchable-popover";
import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatRupiah, formatRupiahInput, formatTanggal, parseRupiahInput } from "@/lib/utils";
import { isAxiosError } from "axios";
import { HandCoins, Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createArrivalDaySettlement, getReservasiSettlementPaymentMethods } from "../service/reservasi-service";
import type { ArrivalDaySettlementPayload, ReservasiSettlementPaymentMethod } from "../types/reservasi";
import { FaSave } from "react-icons/fa";


type Props = {
    invoiceId: number;
    remainingAmount: number;
    onClose: () => void;
    onSaved: () => Promise<void>;
};

const emptyPayment = {
    methodId: "",
    amount: null as string | null,
    depositNumber: "",
    accountHolderName: "",
    fromBank: "",
};

type PaymentFields = typeof emptyPayment;
type PaymentRow = PaymentFields & { id: number; saved: boolean };

type PaymentMethodResult = {
    methods: ReservasiSettlementPaymentMethod[];
    error?: string;
};

function paymentMethodLabel(method: ReservasiSettlementPaymentMethod) {
    return method.account_number ? [method.name, method.account_number].join(" · ") : method.name;
}

function paymentMethodFields(method?: ReservasiSettlementPaymentMethod) {
    const type = (method?.type || method?.name)?.trim().toLowerCase();
    const deposit = type === "deposit";
    const transfer = type === "transfer" || type === "bank_transfer";
    return {
        deposit,
        transfer,
        showBank: Boolean(method && !deposit && type !== "cash" && type !== "tunai"),
    };
}

function toCents(amount: string | number) {
    return Math.round(Number(amount) * 100);
}

export default function PelunasanReservasiModal({ invoiceId, remainingAmount, onClose, onSaved }: Props) {
    const formId = useId();
    const [openingBalance] = useState(() => toCents(remainingAmount));
    const [payments, setPayments] = useState<PaymentRow[]>([{ ...emptyPayment, id: 0, saved: false }]);
    const nextPaymentId = useRef(1);
    const [methodsResult, setMethodsResult] = useState<PaymentMethodResult>();
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [refreshRequired, setRefreshRequired] = useState(false);
    const lifecycle = useRef<AbortController | null>(null);
    const requestLock = useRef(false);

    const [openPaymentMethod, setOpenPaymentMethod] =
        useState<number | null>(null);

    const [searchPaymentMethod, setSearchPaymentMethod] =
        useState("");

    useEffect(() => {
        const controller = new AbortController();
        lifecycle.current = controller;

        async function loadMethods() {
            try {
                const methods = await getReservasiSettlementPaymentMethods(controller.signal);
                if (!controller.signal.aborted) setMethodsResult({ methods });
            } catch (error) {
                if (controller.signal.aborted) return;
                const message = getApiErrorMessage(error, "Gagal memuat metode pembayaran.");
                setMethodsResult({ methods: [], error: message });
                toast.add({ title: message, type: "error" });
            }
        }

        void loadMethods();
        return () => controller.abort();
    }, [loadAttempt]);

    const pendingPayments = payments.filter((payment) => !payment.saved);
    const hasSavedPayments = pendingPayments.length < payments.length;
    const savedTotal = payments.reduce((sum, payment) => sum + (payment.saved ? toCents(payment.amount ?? 0) : 0), 0);
    const enteredTotal = pendingPayments.reduce((sum, payment) => sum + toCents(payment.amount ?? 0), 0);
    const balance = Math.max(0, Math.min(toCents(remainingAmount), openingBalance - savedTotal));
    const autoAmount = String(Math.max(0, balance - enteredTotal) / 100);
    const methods = methodsResult?.methods ?? [];
    const filteredPaymentMethods = methods.filter((method) =>
        paymentMethodLabel(method).toLowerCase().includes(searchPaymentMethod.trim().toLowerCase()),
    );
    const formDisabled = submitting || refreshRequired;

    function addPayment() {
        const id = nextPaymentId.current++;
        setPayments((rows) => [...rows, { ...emptyPayment, id, amount: "", saved: false }]);
    }

    function updatePayment(id: number, values: Partial<PaymentFields>) {
        setPayments((rows) => rows.map((row) => row.id === id && !row.saved ? { ...row, ...values } : row));
    }

    async function runRequest(request: (signal: AbortSignal) => Promise<void>) {
        const signal = lifecycle.current?.signal;
        if (requestLock.current || !signal || signal.aborted) return;

        requestLock.current = true;
        setSubmitting(true);
        try {
            await request(signal);
        } finally {
            requestLock.current = false;
            if (!signal.aborted) setSubmitting(false);
        }
    }

    async function refreshPayment(signal: AbortSignal) {
        setRefreshRequired(true);
        try {
            await onSaved();
        } catch {
            if (!signal.aborted) toast.add({ title: "Detail pembayaran belum berhasil dimuat ulang.", type: "error" });
        }
    }

    function handleClose() {
        if (requestLock.current) return;
        if (hasSavedPayments || refreshRequired) void runRequest(refreshPayment);
        else onClose();
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (requestLock.current) return;
        if (refreshRequired) {
            await runRequest(refreshPayment);
            return;
        }
        if (pendingPayments.length === 0) return;

        const paymentDate = formatTanggal(new Date(), "YYYY-MM-DD");
        if (paymentDate === "-" || !Number.isSafeInteger(balance)) {
            toast.add({ title: "Tanggal atau sisa tagihan tidak valid.", type: "error" });
            return;
        }

        if (!Number.isSafeInteger(enteredTotal) || enteredTotal > balance) {
            toast.add({
                title: "Total pembayaran tidak boleh melebihi " + formatRupiah(balance / 100) + ".",
                type: "error",
            });
            return;
        }

        const submissions: { id: number; number: number; payload: ArrivalDaySettlementPayload }[] = [];

        for (const [index, payment] of payments.entries()) {
            if (payment.saved) continue;

            const number = index + 1;
            const method = methods.find((option) => String(option.id) === payment.methodId);
            const { deposit, transfer, showBank } = paymentMethodFields(method);
            const nominal = payment.amount ?? autoAmount;
            const amount = toCents(nominal);

            if (!method || !Number.isSafeInteger(amount) || amount <= 0 || !/^\d+(?:\.\d{0,2})?$/.test(nominal)) {
                toast.add({
                    title: "Lengkapi metode dan nominal pembayaran " + number + ".",
                    description: "Nominal harus lebih dari Rp0 dengan maksimal dua angka desimal.",
                    type: "error",
                });
                return;
            }
            if (deposit && !payment.depositNumber.trim()) {
                toast.add({ title: "Nomor deposit wajib diisi pada pembayaran " + number + ".", type: "error" });
                return;
            }
            if (transfer && (!payment.accountHolderName.trim() || !payment.fromBank.trim())) {
                toast.add({ title: "Nama pemilik rekening dan bank asal wajib diisi pada pembayaran " + number + ".", type: "error" });
                return;
            }

            submissions.push({
                id: payment.id,
                number,
                payload: {
                    payment_date: paymentDate,
                    payment_type: "bukti_bayar",
                    amount: amount / 100,
                    payment_method_id: method.id,
                    deposit_number: deposit ? payment.depositNumber.trim() : null,
                    account_holder_name: showBank ? payment.accountHolderName.trim() || null : null,
                    from_bank: showBank ? payment.fromBank.trim() || null : null,
                    notes: null,
                },
            });
        }

        await runRequest(async (signal) => {
            for (const { id, number, payload } of submissions) {
                if (signal.aborted) return;
                try {
                    await createArrivalDaySettlement(invoiceId, payload);
                } catch (error) {
                    if (signal.aborted) return;
                    const status = isAxiosError(error) ? error.response?.status : undefined;
                    if (isAxiosError(error) && (status === undefined || status === 408 || status >= 500)) {
                        setRefreshRequired(true);
                        toast.add({
                            title: "Status pembayaran " + number + " belum diketahui.",
                            description: [
                                getApiErrorMessage(error, ""),
                                "Muat ulang detail dan periksa riwayat pembayaran sebelum melanjutkan.",
                            ].filter(Boolean).join("\n"),
                            type: "warning",
                        });
                    } else {
                        toast.add({
                            title: "Pembayaran " + number + " gagal disimpan.",
                            description: getApiErrorMessage(error, "Periksa data lalu coba simpan kembali."),
                            type: "error",
                        });
                    }
                    return;
                }
                if (signal.aborted) return;
                setPayments((rows) => rows.map((row) => row.id === id
                    ? { ...row, amount: String(payload.amount), saved: true }
                    : row));
            }
            toast.add({ title: "Pembayaran berhasil disimpan.", type: "success" });
            await refreshPayment(signal);
        });
    }

    return (
        <AppModal
            open
            onClose={handleClose}
            title="Pelunasan Reservasi"
            icon={<HandCoins size={18} aria-hidden="true" />}
            className="sm:max-w-2xl"
            footer={
                <div className="flex flex-wrap justify-end gap-2">
                    <Button
                        type="button"
                        variant={hasSavedPayments || refreshRequired ? "outline" : "destructive"}
                        onClick={handleClose}
                        disabled={submitting}
                    >
                        {hasSavedPayments || refreshRequired ? "Tutup" : "Batal"}
                    </Button>
                    <Button type="submit" form={formId} variant="primer" disabled={submitting}>
                        {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
                         <FaSave size={14} />
                        {refreshRequired
                            ? submitting ? "Memuat Ulang..." : "Muat Ulang Pembayaran"
                            : submitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </div>
            }
        >
            <form id={formId} onSubmit={handleSubmit} aria-busy={submitting} className="space-y-4" noValidate>
                <dl className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background px-4 py-3">
                    <dt className="text-sm text-muted-foreground">Kurang Bayar</dt>
                    <dd className="text-lg font-bold text-amber-700 tabular-nums dark:text-amber-300">
                        {formatRupiah(balance / 100)}
                    </dd>
                </dl>

                {refreshRequired && (
                    <p role="status" className="text-sm text-muted-foreground">
                        Muat ulang detail untuk memeriksa riwayat dan sisa tagihan.
                    </p>
                )}

                {methodsResult && methods.length === 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <p role="status">{methodsResult.error ?? "Belum ada metode pembayaran aktif."}</p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={formDisabled}
                            onClick={() => {
                                setMethodsResult(undefined);
                                setLoadAttempt((attempt) => attempt + 1);
                            }}
                        >
                            Muat Ulang
                        </Button>
                    </div>
                )}

                <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">Pembayaran</span>
                    <Button
                        type="button"
                        variant="success"
                        size="sm"
                        className="gap-2"
                        aria-label="Tambah baris pembayaran"
                        onClick={addPayment}
                        disabled={formDisabled || balance <= 0 || methods.length === 0}
                    >
                        <Plus size={16} aria-hidden="true" />
                        Tambah
                    </Button>
                </div>

                <div aria-hidden="true" className="grid grid-cols-[2fr_3fr] text-sm font-medium">
                    <span className="px-2.5">Metode Pembayaran</span>
                    <span className="px-2.5">Nominal</span>
                </div>

                {payments.map((payment, index) => {
                    const fieldId = formId + "-payment-" + payment.id;
                    const method = methods.find((option) => String(option.id) === payment.methodId);
                    const { deposit, transfer, showBank } = paymentMethodFields(method);
                    const disabled = formDisabled || payment.saved;

                    return (
                        <fieldset key={payment.id} disabled={disabled} className="min-w-0 space-y-3">
                            <legend className="sr-only">Pembayaran {index + 1}</legend>
                            {payment.saved ? (
                                <div className="flex flex-wrap justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                                    <span>{method ? paymentMethodLabel(method) : ""}</span>
                                    <span className="font-semibold tabular-nums">{formatRupiah(Number(payment.amount))} · Tersimpan</span>
                                </div>
                            ) : (
                                <>
                                    <InputGroup className="h-11 bg-background focus-within:border-primer-40">
                                        <div
                                            role="group"
                                            aria-label="Metode Pembayaran"
                                            className="h-full w-2/5 min-w-0 shrink-0 border-e border-input
                                                [&>button]:h-full [&>button]:gap-2 [&>button]:rounded-none [&>button]:rounded-s-lg
                                                [&>button]:border-0 [&>button]:bg-transparent [&>button]:px-2.5 dark:[&>button]:bg-transparent
                                                [&>button:focus]:ring-0 [&>button:focus-visible]:bg-muted
                                                [&>button>span]:min-w-0 [&>button>span]:truncate [&>button>svg]:shrink-0"
                                        >
                                            <SearchablePopover<ReservasiSettlementPaymentMethod>
                                                open={openPaymentMethod === payment.id}
                                                onOpenChange={(open) => {
                                                    if (open) {
                                                        setOpenPaymentMethod(payment.id);
                                                        setSearchPaymentMethod("");
                                                    } else {
                                                        setOpenPaymentMethod((current) =>
                                                            current === payment.id ? null : current,
                                                        );
                                                    }
                                                }}
                                                search={openPaymentMethod === payment.id ? searchPaymentMethod : ""}
                                                onSearchChange={(search) => {
                                                    if (openPaymentMethod === payment.id) setSearchPaymentMethod(search);
                                                }}
                                                placeholder={methodsResult ? "Pilih metode" : "Memuat..."}
                                                selectedLabel={
                                                    method
                                                        ? paymentMethodLabel(method)
                                                        : undefined
                                                }
                                                selectedKey={method ? String(method.id) : null}
                                                items={openPaymentMethod === payment.id ? filteredPaymentMethods : methods}
                                                getKey={(item) => String(item.id)}
                                                renderItem={(item) =>
                                                    paymentMethodLabel(item)
                                                }
                                                onSelect={(item) => {
                                                    updatePayment(payment.id, {
                                                        methodId: String(item.id),
                                                        depositNumber: "",
                                                        accountHolderName: "",
                                                        fromBank: "",
                                                    });

                                                    setOpenPaymentMethod(null);
                                                    setSearchPaymentMethod("");
                                                }}
                                                emptyText={
                                                    !methodsResult
                                                        ? "Memuat metode pembayaran..."
                                                        : (
                                                            methodsResult.error ??
                                                            "Metode pembayaran tidak ditemukan."
                                                        )
                                                }
                                                disabled={
                                                    disabled ||
                                                    !methodsResult ||
                                                    methods.length === 0
                                                }
                                            />
                                        </div>
                                        <FieldLabel htmlFor={fieldId + "-amount"} className="sr-only">Nominal Pembayaran</FieldLabel>
                                        <InputGroupInput
                                            id={fieldId + "-amount"}
                                            className="h-full min-w-0 px-2.5 text-right tabular-nums focus:ring-0"
                                            inputMode="decimal"
                                            value={formatRupiahInput(payment.amount ?? autoAmount)}
                                            onChange={(event) => {
                                                const amount = parseRupiahInput(event.target.value);
                                                if (amount !== null) updatePayment(payment.id, { amount });
                                            }}
                                            placeholder="Rp 0"
                                            required
                                        />
                                        {pendingPayments.length > 1 && (
                                            <InputGroupAddon align="inline-end" className="shrink-0">
                                                <InputGroupButton
                                                    type="button"
                                                    size="icon-sm"
                                                    className="hover:text-destructive"
                                                    aria-label={`Hapus pembayaran ${index + 1}`}
                                                    onClick={() => setPayments((rows) => rows.filter((row) => row.id !== payment.id))}
                                                >
                                                    <Trash2 size={16} aria-hidden="true" />
                                                </InputGroupButton>
                                            </InputGroupAddon>
                                        )}
                                    </InputGroup>
                                    {deposit && (
                                        <Field>
                                            <FieldLabel htmlFor={fieldId + "-deposit"}>Nomor Deposit</FieldLabel>
                                            <Input
                                                id={fieldId + "-deposit"}
                                                value={payment.depositNumber}
                                                onChange={(event) => updatePayment(payment.id, { depositNumber: event.target.value })}
                                                required
                                            />
                                        </Field>
                                    )}
                                    {showBank && (
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <Field>
                                                <FieldLabel htmlFor={fieldId + "-holder"}>Atas Nama Rekening</FieldLabel>
                                                <Input
                                                    id={fieldId + "-holder"}
                                                    value={payment.accountHolderName}
                                                    onChange={(event) => updatePayment(payment.id, { accountHolderName: event.target.value })}
                                                    required={transfer}
                                                />
                                            </Field>
                                            <Field>
                                                <FieldLabel htmlFor={fieldId + "-bank"}>Bank Asal</FieldLabel>
                                                <Input
                                                    id={fieldId + "-bank"}
                                                    value={payment.fromBank}
                                                    onChange={(event) => updatePayment(payment.id, { fromBank: event.target.value })}
                                                    required={transfer}
                                                />
                                            </Field>
                                        </div>
                                    )}
                                </>
                            )}
                        </fieldset>
                    );
                })}

            </form>
        </AppModal>
    );
}
