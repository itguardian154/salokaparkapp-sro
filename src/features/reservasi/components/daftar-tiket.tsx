import { useEffect, useId, useMemo, useRef, useState } from "react";
import axios from "axios";
import { CalendarClock, CirclePlus, Loader2, Printer, RotateCcw, ScanBarcode, Ticket, Timer, Wallet } from "lucide-react";

import type { FormEvent, ReactNode } from "react";
import TablePagination from "@/components/data-table/table-pagination";
import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import DepositTiketModal from "@/features/ticket-adjustment/deposit/components/deposit-tiket";
import { MAX_DEPOSIT_BARCODES } from "@/features/ticket-adjustment/deposit/types/deposit";
import RescheduleTiketModal from "@/features/ticket-adjustment/reschedule/components/reschedule-tiket";
import { useTiket } from "../hooks/use-tiket";
import { getUnusedSalesOrderTickets, isPrintedAndUnused } from "../service/tiket-service";
import type { Ticket as TicketData, TicketStatusSummary } from "../service/tiket-service";
import { formatDate } from "../utils/reservasi";
import ReprintTiketModal from "./reprint-tiket";

type TicketId = TicketData["id"];
const reprintPageSize = 25;

interface TicketSelection {
    action: "reprint" | "reschedule" | "deposit";
    tickets: Map<TicketId, TicketData>;
}

interface ReprintTicketList {
    tickets: TicketData[];
    page: number;
}

interface DaftarTiketProps {
    renderActions: (disabled: boolean) => ReactNode;
    salesOrderId: number;
    salesOrderNumber: string;
    ticketCreatedCount: number;
    remainingCreateCount: number;
    ticketPrintedCount: number;
    onSuccess: (summary?: TicketStatusSummary) => void | Promise<void>;
}

interface ResetResult {
    confirmed: TicketId[];
    unconfirmed: { id: TicketId; message: string }[];
}

const getErrorMessage = (error: unknown, fallback: string): string => {
    if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;
        if (typeof message === "string") return message;
    }
    return error instanceof Error ? error.message : fallback;
};

const DaftarTiket = ({
    renderActions,
    salesOrderId,
    salesOrderNumber,
    ticketCreatedCount,
    remainingCreateCount,
    ticketPrintedCount,
    onSuccess,
}: DaftarTiketProps) => {
    const { ambilDaftarTiket, resetStatusCetak } = useTiket(salesOrderId);
    const [tickets, setTickets] = useState<TicketData[]>([]);
    const [loadedOrderId, setLoadedOrderId] = useState<number | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ from: 0, to: 0, total: 0, lastPage: 1, pageSize: 0 });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [result, setResult] = useState<ResetResult | null>(null);
    const [selection, setSelection] = useState<TicketSelection | null>(null);
    const [reprintList, setReprintList] = useState<ReprintTicketList | "error" | null>(null);
    const [confirmationOpen, setConfirmationOpen] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [scanMessage, setScanMessage] = useState("");
    const submitLock = useRef(false);
    const scannerRef = useRef<HTMLInputElement>(null);
    const selectionRequest = useRef<AbortController | null>(null);
    const scanCandidates = useRef<TicketData[] | null>(null);
    const scannerId = useId();
    const busy = submitting || refreshing;
    const reprinting = selection?.action === "reprint";
    const rescheduling = selection?.action === "reschedule";
    const depositing = selection?.action === "deposit";
    const canScanTickets = rescheduling || depositing;
    const actionLabel = reprinting ? "Cetak Ulang" : depositing ? "Deposit" : "Reschedule";
    const confirmationTickets = useMemo(
        () => selection && confirmationOpen ? [...selection.tickets.values()] : [],
        [selection, confirmationOpen],
    );

    useEffect(() => {
        if (ticketCreatedCount === 0) return;

        const controller = new AbortController();

        const fetchTickets = async () => {
            try {
                if (!salesOrderNumber.trim()) {
                    throw new Error("Nomor Sales Order tidak ditemukan.");
                }
                const response = await ambilDaftarTiket(salesOrderNumber, page, controller.signal);
                if (controller.signal.aborted) return;

                const orderTickets = response.tickets.filter((ticket) =>
                    Number(ticket.sales_order_id) === salesOrderId,
                );

                setTickets([...new Map(orderTickets.map((ticket) =>
                    [ticket.id, ticket] as const,
                )).values()]);
                const total = response.total ?? ticketCreatedCount;
                setPagination((current) => {
                    const pageSize = response.perPage ?? (page === 1 ? response.tickets.length : current.pageSize);
                    const offset = (page - 1) * pageSize;
                    return {
                        pageSize,
                        from: response.from ?? (orderTickets.length ? offset + 1 : 0),
                        to: response.to ?? (orderTickets.length ? offset + orderTickets.length : 0),
                        total,
                        lastPage: response.lastPage ?? (pageSize ? Math.max(1, Math.ceil(total / pageSize)) : 1),
                    };
                });
                setLoadedOrderId(salesOrderId);
            } catch (err) {
                if (!controller.signal.aborted) {
                    toast.add({
                        title: "Gagal memuat daftar tiket",
                        description: getErrorMessage(err, "Daftar tiket belum tersedia."),
                        type: "error",
                    });
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        void fetchTickets();
        return () => controller.abort();
    }, [loadAttempt, salesOrderId, salesOrderNumber, ambilDaftarTiket, page, ticketCreatedCount]);

    useEffect(() => () => selectionRequest.current?.abort(), []);

    const reprintPage = reprintList && reprintList !== "error" ? reprintList : null;
    const reprintTotal = reprintPage?.tickets.length ?? 0;
    const reprintOffset = ((reprintPage?.page ?? 1) - 1) * reprintPageSize;
    const visibleTickets = reprinting
        ? reprintPage?.tickets.slice(reprintOffset, reprintOffset + reprintPageSize) ?? []
        : tickets;
    const visiblePage = reprinting ? reprintPage?.page ?? 1 : page;
    const visiblePagination = reprinting ? {
        from: visibleTickets.length ? reprintOffset + 1 : 0,
        to: reprintOffset + visibleTickets.length,
        total: reprintTotal,
        lastPage: Math.max(1, Math.ceil(reprintTotal / reprintPageSize)),
    } : pagination;

    const isSelectable = (ticket: TicketData) => reprinting
        ? isPrintedAndUnused(ticket)
        : ticket.date_used == null && (!depositing || Boolean(ticket.barcode?.trim()));
    const selectableTickets = selection ? visibleTickets.filter(isSelectable) : [];
    const selectionCount = selection?.tickets.size ?? 0;
    const exceedsDepositLimit = depositing && selectionCount > MAX_DEPOSIT_BARCODES;
    const TicketRow = selection ? "label" : "div";

    const listLoading = reprinting ? reprintList === null : loading;
    const candidatesReady = reprinting ? reprintPage !== null : loadedOrderId === salesOrderId && !loading;
    const canContinue = selectionCount > 0 && !exceedsDepositLimit && !busy && !scanning && result === null;
    const allSelected = selectableTickets.length > 0 && selectableTickets.every((ticket) => selection?.tickets.has(ticket.id));
    const selectionDisabled = !candidatesReady || busy || result !== null;

    const updateSelection = (affectedTickets: TicketData[], checked: boolean) => {
        setSelection((current) => {
            if (current === null) return current;

            const next = new Map(current.tickets);
            for (const ticket of affectedTickets) {
                if (checked) next.set(ticket.id, ticket);
                else next.delete(ticket.id);
            }
            return { ...current, tickets: next };
        });
    };

    const closeConfirmation = () => {
        if (submitLock.current) return;
        setConfirmationOpen(false);
        scannerRef.current?.focus();
    };

    const clearSelection = () => {
        selectionRequest.current?.abort();
        selectionRequest.current = null;
        scanCandidates.current = null;
        setReprintList(null);
        setScanning(false);
        setScanMessage("");
        setConfirmationOpen(false);
        setSelection(null);
    };

    const loadReprintTickets = async () => {
        if (selectionRequest.current) return;

        const controller = new AbortController();
        selectionRequest.current = controller;
        setReprintList(null);
        try {
            const candidates = await getUnusedSalesOrderTickets(
                salesOrderId, salesOrderNumber, ticketCreatedCount, controller.signal,
            );
            if (!controller.signal.aborted) {
                setReprintList({ tickets: candidates.filter(isPrintedAndUnused), page: 1 });
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                setReprintList("error");
                toast.add({
                    title: "Gagal memuat tiket tercetak",
                    description: getErrorMessage(error, "Daftar tiket belum tersedia."),
                    type: "error",
                });
            }
        } finally {
            if (selectionRequest.current === controller) selectionRequest.current = null;
        }
    };

    const handleScan = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const input = scannerRef.current;
        const code = input?.value.trim();
        if (!input || !code || !canScanTickets || confirmationOpen || selectionRequest.current) return;

        const controller = new AbortController();
        selectionRequest.current = controller;
        setScanning(true);
        setScanMessage("");
        input.focus();

        try {
            const candidates = scanCandidates.current ?? await getUnusedSalesOrderTickets(
                salesOrderId, salesOrderNumber, ticketCreatedCount, controller.signal,
            );
            if (controller.signal.aborted) return;

            scanCandidates.current = candidates;
            const matches = candidates.filter((ticket) => ticket.barcode?.trim() === code && isSelectable(ticket));
            input.value = "";
            if (matches.length === 0) {
                toast.add({ title: "Barcode tidak cocok dengan tiket yang tersedia.", type: "error" });
                return;
            }
            updateSelection(matches, true);
            setScanMessage(`${matches.length} tiket dicentang.`);
        } catch (error) {
            if (!controller.signal.aborted) {
                toast.add({
                    title: "Gagal mencari kode tiket",
                    description: getErrorMessage(error, "Coba lagi."),
                    type: "error",
                });
            }
        } finally {
            if (selectionRequest.current === controller) {
                selectionRequest.current = null;
                setScanning(false);
            }
        }
    };

    const reloadReservation = async (summary?: TicketStatusSummary) => {
        try {
            await onSuccess(summary);
            return true;
        } catch (err) {
            toast.add({
                title: "Gagal memperbarui detail reservasi",
                description: getErrorMessage(err, "Muat ulang detail reservasi untuk mencoba lagi."),
                type: "error",
            });
            return false;
        }
    };

    const handleTicketAdjustmentSuccess = async () => {
        const refreshed = await reloadReservation();
        clearSelection();
        if (refreshed) return;

        setLoadedOrderId(null);
        setLoading(true);
        setLoadAttempt((attempt) => attempt + 1);
    };

    const handleReset = async () => {
        if (selection?.action !== "reprint" || !confirmationOpen || !canContinue || submitLock.current) return;

        submitLock.current = true;
        setSubmitting(true);
        const ids = [...selection.tickets.keys()];
        try {
            let confirmed: TicketId[] = [];
            let failureMessage = "Status reset belum terkonfirmasi.";
            let responseMatchesOrder = false;
            let summary: TicketStatusSummary | undefined;

            try {
                const { data } = await resetStatusCetak(ids);
                responseMatchesOrder = Number(data.sales_order_id) === salesOrderId;
                if (!responseMatchesOrder) throw new Error("Respons reset tidak sesuai dengan Sales Order.");

                if (data.summary && [
                    data.summary.ticket_created_count,
                    data.summary.ticket_printed_count,
                    data.summary.ticket_used_count,
                ].every((count) => Number.isInteger(count) && count >= 0)) {
                    summary = data.summary;
                }

                const returnedIds = new Set(Object.values(data.ticket_ids ?? {}).map(Number));
                if (returnedIds.size !== Number(data.reset_count)) {
                    throw new Error("Respons reset tidak sesuai dengan Sales Order atau jumlah tiket.");
                }
                confirmed = ids.filter((id) => returnedIds.has(Number(id)));
            } catch (error) {
                failureMessage = getErrorMessage(error, failureMessage);
            }

            const confirmedIds = new Set(confirmed);
            const unconfirmed = ids
                .filter((id) => !confirmedIds.has(id))
                .map((id) => ({ id, message: failureMessage }));
            setResult({ confirmed, unconfirmed });
            if (confirmed.length > 0) {
                toast.add({
                    title: `${confirmed.length} tiket berhasil direset.`,
                    type: "success",
                });
            }
            if (unconfirmed.length > 0) {
                toast.add({
                    title: `${unconfirmed.length} reset belum terkonfirmasi.`,
                    description: "Perbarui data dan periksa status tiket sebelum mencoba lagi.",
                    type: "warning",
                });
            }
            setTickets((prev) => prev.map((ticket) => confirmedIds.has(ticket.id) ? { ...ticket, is_printed: false, printed_at: null } : ticket));
            if (responseMatchesOrder) await reloadReservation(summary);
        } finally {
            clearSelection();
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    const refreshData = async () => {
        if (submitLock.current || busy) return;
        submitLock.current = true;
        setRefreshing(true);
        try {
            await reloadReservation();
        } finally {
            submitLock.current = false;
            setRefreshing(false);
        }
    };

    const changePage = (nextPage: number) => {
        if (busy || result !== null || nextPage === visiblePage) return;
        if (reprinting && reprintPage) {
            setReprintList({ ...reprintPage, page: nextPage });
            return;
        }

        setLoading(true);
        setLoadedOrderId(null);
        setPage(nextPage);
    };

    if (ticketCreatedCount === 0) {
        return (
            <DetailSection icon={Ticket} title="Tiket" variant="orange">
                <div className="flex flex-col items-center gap-4 px-5 py-10 text-center">
                    <Ticket className="size-8 text-muted-foreground" aria-hidden="true" />
                    <p className="text-sm text-muted-foreground">Belum ada tiket untuk reservasi ini.</p>
                    {renderActions(false)}
                </div>
            </DetailSection>
        );
    }

    const resetFeedback = result && (
        <div className="space-y-3" aria-live="polite">
            {result.confirmed.length > 0 && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/30 dark:text-green-300">
                    <p className="font-semibold">{result.confirmed.length} tiket berhasil direset.</p>
                    <p>Setelah data diperbarui, gunakan menu Cetak Tiket untuk mencetak kembali.</p>
                    <p className="mt-1 break-words">ID tiket: {result.confirmed.join(", ")}</p>
                </div>
            )}
            {result.unconfirmed.length > 0 && (
                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                    <p className="font-semibold">{result.unconfirmed.length} reset belum terkonfirmasi.</p>
                    <ul className="list-disc space-y-1 pl-5">
                        {result.unconfirmed.map(({ id, message }) => (
                            <li key={id}>#{id}: {message}</li>
                        ))}
                    </ul>
                    <p>Perbarui data dan periksa status tiket sebelum mencoba reset lagi.</p>
                </div>
            )}
        </div>
    );
    return (
        <DetailSection
            icon={Ticket}
            title={selection ? (
                <>
                    <span className="sm:hidden">{actionLabel}</span>
                    <span className="hidden sm:inline">Pilih Tiket untuk {actionLabel}</span>
                </>
            ) : "Daftar Tiket"}
            variant="orange"
            className="flex max-h-full min-h-0 flex-col"
            headerClassName={`shrink-0 [&>div]:px-3 [&>div]:py-2 max-sm:[&>div>div]:gap-2 max-sm:[&>div>div>div:first-child]:gap-1.5 sm:[&>div]:px-6 sm:[&>div]:py-3 sm:[@media(max-height:30rem)]:[&>div]:py-1.5 ${
                selection ? "" : "max-sm:[&>div>div]:flex-col max-sm:[&>div>div]:items-stretch"
            }`}
            action={selection ? (
                <div className="flex max-w-[75%] shrink-0 flex-wrap items-center justify-end gap-1.5 sm:max-w-none sm:gap-2 max-sm:[&>button]:px-2 max-sm:[&>button]:text-xs">
                    <Button type="button" size="lg" variant="destructive" onClick={clearSelection} disabled={busy}>
                        Batal
                    </Button>
                    <Button
                        type="button"
                        size="lg"
                        variant={reprinting ? "amberBorder" : depositing ? "slate" : "purple"}
                        onClick={() => setConfirmationOpen(true)}
                        disabled={!canContinue}
                    >
                        <span>
                            Lanjutkan ({selectionCount.toLocaleString("id-ID")}<span className="hidden sm:inline"> tiket</span>)
                        </span>
                    </Button>
                </div>
            ) : (
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-sm:[&>button]:text-xs">
                    {renderActions(busy || result !== null)}
                    <Button
                        type="button"
                        size="lg"
                        variant="purple"
                        aria-label="Reschedule"
                        title="Reschedule"
                        className="max-sm:size-10 max-sm:px-0"
                        disabled={busy || result !== null}
                        onClick={() => setSelection({ action: "reschedule", tickets: new Map() })}
                    >
                        <CalendarClock size={16} aria-hidden="true" />
                        <span className="hidden sm:inline">Reschedule</span>
                    </Button>
                    <Button
                        type="button"
                        size="lg"
                        variant="slate"
                        aria-label="Deposit"
                        title="Deposit"
                        className="max-sm:size-10 max-sm:px-0"
                        disabled={busy || result !== null}
                        onClick={() => setSelection({ action: "deposit", tickets: new Map() })}
                    >
                        <Wallet size={16} aria-hidden="true" />
                        <span className="hidden sm:inline">Deposit</span>
                    </Button>
                    {result !== null ? (
                        <Button type="button" size="lg" onClick={() => void refreshData()} disabled={busy} className="gap-2">
                            {refreshing && <Loader2 className="h-4 w-4 animate-spin" />}
                            {refreshing ? "Memperbarui..." : "Perbarui Data"}
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            size="lg"
                            variant="amberBorder"
                            aria-label="Cetak Ulang"
                            title="Cetak Ulang"
                            onClick={() => {
                                setSelection({ action: "reprint", tickets: new Map() });
                                void loadReprintTickets();
                            }}
                            disabled={busy || ticketPrintedCount === 0}
                            className="gap-2 max-sm:size-10 max-sm:px-0"
                        >
                            <RotateCcw size={16} aria-hidden="true" />
                            <span className="hidden sm:inline">Cetak Ulang</span>
                        </Button>
                    )}
                </div>
            )}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-2 p-2 sm:gap-3 sm:p-4 [@media(max-height:30rem)]:gap-1.5 [@media(max-height:30rem)]:py-1">
                <dl className="grid shrink-0 grid-cols-4 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/80 dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-900 sm:gap-3 sm:divide-x-0 sm:border-0 sm:bg-transparent dark:sm:bg-transparent">
                    {[
                        { label: "Belum Dibuat", value: remainingCreateCount, icon: CirclePlus, style: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
                        { label: "Sudah Dibuat", value: ticketCreatedCount, icon: Ticket, style: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300" },
                        { label: "Sudah Dicetak", value: ticketPrintedCount, icon: Printer, style: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
                        { label: "Belum Dicetak", value: Math.max(0, ticketCreatedCount - ticketPrintedCount), icon: Timer, style: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
                    ].map(({ label, value, icon: Icon, style }) => (
                        <div key={label} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1 gap-y-0.5 px-1.5 py-1 sm:flex sm:gap-2 sm:rounded-xl sm:border sm:bg-slate-50 sm:p-3 dark:sm:bg-slate-900 sm:[@media(max-height:30rem)]:px-2 sm:[@media(max-height:30rem)]:py-0.5">
                            <span aria-hidden="true" className={`col-start-1 row-start-1 flex size-4.5 shrink-0 items-center justify-center rounded-md sm:size-9 sm:rounded-lg sm:[@media(max-height:30rem)]:hidden ${style}`}>
                                <Icon className="size-3 sm:size-[18px]" />
                            </span>
                            <div className="contents sm:block sm:min-w-0 sm:[@media(max-height:30rem)]:flex sm:[@media(max-height:30rem)]:items-center sm:[@media(max-height:30rem)]:gap-2">
                                <dt className="col-span-2 row-start-2 text-[10px] leading-tight font-medium text-muted-foreground sm:text-xs">{label}</dt>
                                <dd className="col-start-2 row-start-1 text-xs leading-none font-bold tracking-tight tabular-nums sm:text-xl sm:leading-normal sm:tracking-normal sm:[@media(max-height:30rem)]:text-sm">{value.toLocaleString("id-ID")}</dd>
                            </div>
                        </div>
                    ))}
                </dl>

                <div className="contents sm:[@media(max-height:30rem)]:grid sm:[@media(max-height:30rem)]:shrink-0 sm:[@media(max-height:30rem)]:auto-cols-fr sm:[@media(max-height:30rem)]:grid-flow-col sm:[@media(max-height:30rem)]:items-start sm:[@media(max-height:30rem)]:gap-2">
                    {canScanTickets && (
                        <form className="min-w-0 shrink-0 space-y-1.5 rounded-lg border p-2 sm:p-3 sm:[@media(max-height:30rem)]:p-1" onSubmit={(event) => void handleScan(event)}>
                            <Label htmlFor={scannerId} className="sr-only sm:not-sr-only sm:[@media(max-height:30rem)]:sr-only">Scan Barcode Tiket</Label>
                            <div className="flex gap-2">
                                <Input
                                    id={scannerId}
                                    ref={scannerRef}
                                    type="text"
                                    autoFocus
                                    autoComplete="off"
                                    spellCheck={false}
                                    readOnly={scanning}
                                    placeholder="Scan barcode atau masukkan kode tiket"
                                    className="min-w-0"
                                />
                                <Button type="submit" variant="outline" className="gap-2" disabled={scanning}>
                                    {scanning ? (
                                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                                    ) : (
                                        <ScanBarcode size={16} aria-hidden="true" />
                                    )}
                                    {scanning ? "Mencari..." : "Pilih"}
                                </Button>
                            </div>
                            <p role="status" className="break-all text-xs text-muted-foreground">
                                {scanning ? "Mencari kode tiket di reservasi ini..." : scanMessage}
                            </p>
                        </form>
                    )}

                    {candidatesReady && (
                        <fieldset
                            className="min-w-0 shrink-0 rounded-lg border px-2 py-1 sm:px-3 sm:py-2 max-sm:[&_button]:grid max-sm:[&_button]:size-9 max-sm:[&_button]:place-items-center max-sm:[&_span]:text-[11px]"
                            disabled={busy || result !== null}
                        >
                            <TablePagination
                                currentPage={visiblePage}
                                lastPage={visiblePagination.lastPage}
                                fromPage={visiblePagination.from}
                                toPage={visiblePagination.to}
                                totalData={visiblePagination.total}
                                onPrev={() => changePage(visiblePage - 1)}
                                onNext={() => changePage(visiblePage + 1)}
                            />
                        </fieldset>
                    )}
                </div>

                <div className="flex min-h-0 flex-1 flex-col gap-2 rounded-lg border p-2 sm:p-3 [@media(max-height:30rem)]:py-1">
                    {selection && candidatesReady && visibleTickets.length > 0 && (
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pb-2">
                            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold sm:text-sm">
                                <input
                                    type="checkbox"
                                    className="size-5 shrink-0 sm:size-4"
                                    checked={allSelected}
                                    disabled={selectionDisabled || selectableTickets.length === 0}
                                    onChange={(event) => updateSelection(selectableTickets, event.target.checked)}
                                />
                                Pilih semua di halaman ini
                            </label>

                            <span className="text-xs text-muted-foreground tabular-nums">
                                {selectionCount.toLocaleString("id-ID")} tiket dipilih
                            </span>
                            {exceedsDepositLimit && (
                                <p role="alert" className="w-full text-xs text-destructive">
                                    Maksimal {MAX_DEPOSIT_BARCODES} tiket per pengajuan deposit.
                                </p>
                            )}
                        </div>
                    )}
                    <div
                        role="region"
                        aria-label="Baris daftar tiket"
                        tabIndex={0}
                        className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain rounded-md after:h-16 focus-visible:outline-2 focus-visible:outline-ring max-md:[@media(max-height:36rem)]:after:block md:[@media(max-height:30rem)]:after:block"
                    >
                        {resetFeedback}
                        {listLoading ? (
                            <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
                                <Loader2 className="h-5 w-5 animate-spin" />Mengambil daftar tiket...
                            </div>
                        ) : candidatesReady && visibleTickets.length > 0 ? (
                            visibleTickets.map((ticket) => (
                                <TicketRow key={ticket.id} className="flex items-start gap-2 rounded-xl border p-2 max-sm:border-slate-200 max-sm:bg-slate-50/70 dark:max-sm:border-slate-700 dark:max-sm:bg-slate-900/70 sm:items-center sm:gap-3 sm:rounded-md sm:p-3">
                                    {selection && (
                                        <input
                                            type="checkbox"
                                            className="mt-0.5 size-5 shrink-0 sm:mt-0 sm:size-4"
                                            checked={selection.tickets.has(ticket.id)}
                                            disabled={selectionDisabled || !isSelectable(ticket)}
                                            onChange={(event) => updateSelection([ticket], event.target.checked)}
                                        />
                                    )}
                                    <span aria-hidden="true" className={`mt-0.5 size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300 sm:mt-0 sm:size-5 sm:bg-transparent sm:text-primary dark:sm:bg-transparent dark:sm:text-primary ${selection ? "hidden sm:flex" : "flex"}`}>
                                        <Ticket className="size-4 sm:size-5" />
                                    </span>
                                    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold [overflow-wrap:anywhere] sm:truncate">{ticket.product_name}</p>
                                            <p className="break-all text-xs text-muted-foreground sm:truncate">{ticket.barcode}</p>
                                            {ticket.is_reschedule && ticket.date_plan && (
                                                <p className="text-xs text-muted-foreground">Jadwal baru {formatDate(ticket.date_plan)}</p>
                                            )}
                                        </div>
                                        <div className="flex shrink-0 flex-wrap items-center gap-1 sm:flex-col sm:items-end">
                                            {ticket.date_used != null ? (
                                                <Badge variant="muted">Sudah Digunakan</Badge>
                                            ) : ticket.is_printed ? (
                                                <Badge variant="success">Sudah Dicetak</Badge>
                                            ) : (
                                                <Badge variant="warning">Belum Dicetak</Badge>
                                            )}
                                            {ticket.is_reschedule && <Badge variant="violet">Sudah Reschedule</Badge>}
                                        </div>
                                    </div>
                                </TicketRow>
                            ))
                        ) : candidatesReady ? (
                            <p className="p-4 text-center text-sm text-muted-foreground">
                                {reprinting ? "Tidak ada tiket tercetak yang bisa dicetak ulang." : "Tidak ada tiket di halaman ini."}
                            </p>
                        ) : reprinting ? (
                            <div className="p-4 text-center">
                                <Button type="button" variant="outline" onClick={() => void loadReprintTickets()}>
                                    Coba Lagi
                                </Button>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            {confirmationOpen && rescheduling && (
                <RescheduleTiketModal
                    salesOrderId={salesOrderId}
                    tickets={confirmationTickets}
                    onClose={closeConfirmation}
                    onSuccess={handleTicketAdjustmentSuccess}
                />
            )}
            {confirmationOpen && depositing && (
                <DepositTiketModal
                    salesOrderId={salesOrderId}
                    tickets={confirmationTickets}
                    onClose={closeConfirmation}
                    onSuccess={handleTicketAdjustmentSuccess}
                />
            )}
            {confirmationOpen && reprinting && (
                <ReprintTiketModal
                    tickets={confirmationTickets}
                    submitting={submitting}
                    onClose={closeConfirmation}
                    onConfirm={() => void handleReset()}
                />
            )}
        </DetailSection>
    );
};

export default DaftarTiket;
