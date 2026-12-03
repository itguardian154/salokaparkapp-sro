import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { AlertCircle, CirclePlus, Loader2, Printer, RotateCcw, Ticket, Timer } from "lucide-react";

import type { ReactNode } from "react";
import TablePagination from "@/components/data-table/table-pagination";
import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useTiket } from "../hooks/use-tiket";
import type { Ticket as TicketData, TicketStatusSummary } from "../service/tiket-service";

type TicketId = TicketData["id"];

const canReprint = (ticket: TicketData) =>
    ticket.is_printed === true && ticket.date_used == null;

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
    const [selectedIds, setSelectedIds] = useState<TicketId[]>([]);
    const [loadedOrderId, setLoadedOrderId] = useState<number | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ from: 0, to: 0, total: 0, lastPage: 1, pageSize: 0 });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [result, setResult] = useState<ResetResult | null>(null);
    const submitLock = useRef(false);
    const busy = submitting || refreshing;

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

    const reprintableTickets = useMemo(() => tickets.filter(canReprint), [tickets]);
    const selectedTickets = reprintableTickets.filter((ticket) => selectedIds.includes(ticket.id));

    const candidatesReady = loadedOrderId === salesOrderId && !loading;
    const canSubmit = candidatesReady && !busy && result === null &&
        selectedTickets.length > 0;
    const allSelected = reprintableTickets.length > 0 && selectedTickets.length === reprintableTickets.length;
    const selectionDisabled = !candidatesReady || busy || result !== null;

    const reloadAfterReset = async (summary?: TicketStatusSummary) => {
        try {
            await onSuccess(summary);
        } catch (err) {
            toast.add({
                title: "Gagal memperbarui detail reservasi",
                description: getErrorMessage(err, "Gunakan tombol Perbarui Data untuk mencoba lagi."),
                type: "error",
            });
        }
    };

    const handleReset = async () => {
        if (!canSubmit || submitLock.current) return;

        submitLock.current = true;
        setSubmitting(true);
        const ids = selectedTickets.map((ticket) => ticket.id);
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
            setSelectedIds([]);
            if (responseMatchesOrder) await reloadAfterReset(summary);
        } finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    const refreshData = async () => {
        if (submitLock.current || busy) return;
        submitLock.current = true;
        setRefreshing(true);
        try {
            await reloadAfterReset();
        } finally {
            submitLock.current = false;
            setRefreshing(false);
        }
    };

    const changePage = (nextPage: number) => {
        if (busy || result !== null || nextPage === page) return;
        setSelectedIds([]);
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

    return (
        <DetailSection
            icon={Ticket}
            title="Daftar Tiket"
            variant="orange"
            action={
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {renderActions(busy || result !== null)}
                    {result !== null ? (
                        <Button type="button" size="lg" onClick={() => void refreshData()} disabled={busy} className="gap-2">
                            {refreshing && <Loader2 className="h-4 w-4 animate-spin" />}
                            {refreshing ? "Memperbarui..." : "Perbarui Data"}
                        </Button>
                    ) : candidatesReady && selectedTickets.length > 0 && (
                        <Button
                            type="button"
                            size="lg"
                            variant="amberBorder"
                            onClick={() => void handleReset()}
                            disabled={!canSubmit}
                            className="gap-2"
                        >
                            {submitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <RotateCcw size={16} />
                            )}
                            {submitting
                                ? "Mereset Status..."
                                : `Cetak Ulang (${selectedTickets.length})`}
                        </Button>
                    )}
                </div>
            }
        >
            <div className="space-y-5 p-5">
                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                        { label: "Belum Dibuat", value: remainingCreateCount, icon: CirclePlus, style: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
                        { label: "Sudah Dibuat", value: ticketCreatedCount, icon: Ticket, style: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300" },
                        { label: "Sudah Dicetak", value: ticketPrintedCount, icon: Printer, style: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
                        { label: "Belum Dicetak", value: Math.max(0, ticketCreatedCount - ticketPrintedCount), icon: Timer, style: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
                    ].map(({ label, value, icon: Icon, style }) => (
                        <div key={label} className="flex min-w-0 flex-col gap-2 rounded-xl border bg-slate-50 p-3 dark:bg-slate-900 sm:flex-row sm:items-center sm:p-4">
                            <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${style}`}>
                                <Icon size={18} aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                                <dd className="text-xl font-bold tabular-nums">{value.toLocaleString("id-ID")}</dd>
                            </div>
                        </div>
                    ))}
                </dl>

                {result !== null ? (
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
                                <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5">
                                    {result.unconfirmed.map(({ id, message }) => (
                                        <li key={id}>#{id}: {message}</li>
                                    ))}
                                </ul>
                                <p>Perbarui data dan periksa status tiket sebelum mencoba reset lagi.</p>
                            </div>
                        )}
                    </div>
                ) : null}

                {candidatesReady && (
                    <fieldset className="min-w-0 rounded-lg border px-3 py-2" disabled={busy || result !== null}>
                        <TablePagination
                            currentPage={page}
                            lastPage={pagination.lastPage}
                            fromPage={pagination.from}
                            toPage={pagination.to}
                            totalData={pagination.total}
                            onPrev={() => changePage(page - 1)}
                            onNext={() => changePage(page + 1)}
                        />
                    </fieldset>
                )}

                {loading ? (
                    <div className="flex min-h-36 items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" />Mengambil daftar tiket...
                    </div>
                ) : candidatesReady && tickets.length > 0 ? (
                    <div className="space-y-2 rounded-lg border p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                            <label className="flex items-center gap-2 text-sm font-semibold">
                                <input
                                    type="checkbox"
                                    checked={allSelected}
                                    disabled={selectionDisabled || reprintableTickets.length === 0}
                                    onChange={(e) =>
                                        setSelectedIds(
                                            e.target.checked
                                                ? reprintableTickets.map((ticket) => ticket.id)
                                                : [],
                                        )
                                    }
                                />
                                Pilih Semua Tiket
                            </label>

                            <span className="text-xs text-muted-foreground tabular-nums">
                                {selectedTickets.length} dari {reprintableTickets.length} dipilih
                            </span>
                        </div>
                        <div className="space-y-2">
                            {tickets.map((ticket) => (
                                <label key={ticket.id} className="flex items-center gap-3 rounded-md border p-3">
                                    <input type="checkbox" checked={selectedIds.includes(ticket.id)} disabled={selectionDisabled || !canReprint(ticket)} onChange={(e) => {
                                        const checked = e.target.checked;
                                        setSelectedIds((prev) => checked ? [...new Set([...prev, ticket.id])] : prev.filter((id) => id !== ticket.id));
                                    }} />
                                    <Ticket className="h-5 w-5 shrink-0 text-primary" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold">{ticket.product_name}</p>
                                        <p className="truncate text-xs text-muted-foreground">{ticket.barcode}</p>
                                    </div>
                                    <div className="flex shrink-0 flex-col items-end gap-1">
                                        {ticket.date_used != null ? (
                                            <Badge variant="muted">Sudah Digunakan</Badge>
                                        ) : ticket.is_printed ? (
                                            <Badge variant="success">Sudah Dicetak</Badge>
                                        ) : (
                                            <Badge variant="warning">Belum Dicetak</Badge>
                                        )}
                        
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>
                ) : candidatesReady ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                        Tidak ada tiket di halaman ini.
                    </p>
                ) : (
                    <div className="space-y-3 rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                        <p>Daftar tiket gagal dimuat.</p>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setLoading(true);
                                setLoadAttempt((attempt) => attempt + 1);
                            }}
                        >
                            Coba Lagi
                        </Button>
                    </div>
                )}

                {selectedTickets.length > 0 && (
                    <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <p>Status tiket yang dipilih akan dikembalikan ke Belum Dicetak. Gunakan Cetak Tiket untuk mengirimnya ke printer.</p>
                    </div>
                )}
            </div>
        </DetailSection>
    );
};

export default DaftarTiket;
