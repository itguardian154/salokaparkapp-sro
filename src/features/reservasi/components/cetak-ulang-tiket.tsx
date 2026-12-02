import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { AlertCircle, Loader2, RotateCcw, Ticket } from "lucide-react";

import type { ReactNode } from "react";
import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useTiket } from "../hooks/use-tiket";
import type { Ticket as TicketData } from "../service/tiket-service";

type TicketId = TicketData["id"];

const canReprint = (ticket: TicketData) =>
    ticket.is_printed === true && ticket.date_used == null;

interface DaftarTiketProps {
    renderActions: (disabled: boolean) => ReactNode;
    salesOrderId: number;
    salesOrderNumber: string;
    ticketPrintedCount: number;
    onSuccess: () => void | Promise<void>;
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
    ticketPrintedCount,
    onSuccess,
}: DaftarTiketProps) => {
    const { ambilDaftarTiket, resetStatusCetak } = useTiket(salesOrderId);
    const [tickets, setTickets] = useState<TicketData[]>([]);
    const [selectedIds, setSelectedIds] = useState<TicketId[]>([]);
    const [loadedOrderId, setLoadedOrderId] = useState<number | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [result, setResult] = useState<ResetResult | null>(null);
    const submitLock = useRef(false);
    const busy = submitting || refreshing;

    useEffect(() => {
        let cancelled = false;

        const fetchTickets = async () => {
            try {
                if (!salesOrderNumber.trim()) {
                    throw new Error("Nomor Sales Order tidak ditemukan.");
                }
                const response = await ambilDaftarTiket(salesOrderNumber);
                if (cancelled) return;

                const orderTickets = response.filter((ticket) =>
                    Number(ticket.sales_order_id) === salesOrderId,
                );

                setTickets([...new Map(orderTickets.map((ticket) =>
                    [ticket.id, ticket] as const,
                )).values()]);
                setLoadedOrderId(salesOrderId);
            } catch (err) {
                if (!cancelled) {
                    toast.add({
                        title: "Gagal memuat daftar tiket",
                        description: getErrorMessage(err, "Daftar tiket belum tersedia."),
                        type: "error",
                    });
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void fetchTickets();
        return () => { cancelled = true; };
    }, [loadAttempt, salesOrderId, salesOrderNumber, ambilDaftarTiket]);

    const reprintableTickets = useMemo(() => tickets.filter(canReprint), [tickets]);
    const selectedTickets = reprintableTickets.filter((ticket) => selectedIds.includes(ticket.id));

    const candidatesReady = loadedOrderId === salesOrderId && !loading;
    const canSubmit = candidatesReady && !busy && result === null &&
        selectedTickets.length > 0;
    const allSelected = reprintableTickets.length > 0 && selectedTickets.length === reprintableTickets.length;
    const selectionDisabled = !candidatesReady || busy || result !== null;

    const handleReset = async () => {
        if (!canSubmit || submitLock.current) return;

        submitLock.current = true;
        setSubmitting(true);
        const ids = selectedTickets.map((ticket) => ticket.id);
        const resetTickets = new Map<TicketId, TicketData>();
        const unconfirmed: ResetResult["unconfirmed"] = [];

        try {
            // Endpoint bekerja per tiket. Proses berurutan, tanpa retry otomatis.
            for (const ticketId of ids) {
                try {
                    const response = await resetStatusCetak(ticketId);
                    const updatedTicket = response.data.ticket;
                    if (
                        String(updatedTicket.id) !== String(ticketId) ||
                        Number(updatedTicket.sales_order_id) !== salesOrderId ||
                        updatedTicket.is_printed !== false
                    ) {
                        throw new Error("Response reset tidak sesuai dengan tiket yang dipilih.");
                    }
                    resetTickets.set(ticketId, updatedTicket);
                } catch (err) {
                    // Timeout juga dapat terjadi setelah backend berhasil melakukan reset.
                    unconfirmed.push({
                        id: ticketId,
                        message: getErrorMessage(err, "Status reset belum terkonfirmasi."),
                    });
                }
            }

            const confirmed = [...resetTickets.keys()];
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
            setTickets((prev) => prev.map((ticket) => resetTickets.get(ticket.id) ?? ticket));
            setSelectedIds([]);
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
            await onSuccess();
        } catch (err) {
            toast.add({
                title: "Gagal memperbarui detail reservasi",
                description: getErrorMessage(err, "Gunakan tombol Perbarui Data untuk mencoba lagi."),
                type: "error",
            });
        } finally {
            submitLock.current = false;
            setRefreshing(false);
        }
    };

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
                    ) : (
                        <Button type="button" size="lg" variant="amberBorder" onClick={() => void handleReset()} disabled={!canSubmit} className="gap-2">
                            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw size={16} />}
                            {submitting ? "Mereset Status..." : selectedTickets.length > 0 ? `Cetak Ulang (${selectedTickets.length})` : "Cetak Ulang Tiket"}
                        </Button>
                    )}
                </div>
            }
        >
            <div className="space-y-5 p-5">
                <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border bg-slate-50 p-4 dark:bg-slate-900">
                        <p className="text-xs text-muted-foreground">Total Tiket Dicetak</p>
                        <p className="mt-1 text-2xl font-bold">{ticketPrintedCount}</p>
                    </div>
                    <div className="rounded-lg border bg-slate-50 p-4 dark:bg-slate-900">
                        <p className="text-xs text-muted-foreground">Tiket Dipilih</p>
                        <p className="mt-1 text-2xl font-bold">{selectedTickets.length}</p>
                    </div>
                </div>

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

                {loading ? (
                    <div className="flex min-h-36 items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" />Mengambil daftar tiket...
                    </div>
                ) : candidatesReady && tickets.length > 0 ? (
                    <div className="space-y-2 rounded-lg border p-3">
                        <label className="flex items-center gap-2 border-b pb-3 text-sm font-semibold">
                            <input type="checkbox" checked={allSelected} disabled={selectionDisabled || reprintableTickets.length === 0} onChange={(e) => setSelectedIds(e.target.checked ? reprintableTickets.map((ticket) => ticket.id) : [])} />
                            Pilih Semua untuk Cetak Ulang ({reprintableTickets.length})
                        </label>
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
                                        <span className="text-xs text-muted-foreground">#{ticket.id}</span>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>
                ) : candidatesReady ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                        Belum ada tiket untuk nomor SO ini.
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

                <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="space-y-1">
                        <p>Status tiket terpilih akan diubah menjadi belum dicetak. ID dan barcode tetap sama.</p>
                        <p>Reset tidak langsung mengirim tiket ke printer. Menu Cetak Tiket dapat memuat semua tiket belum dicetak, termasuk tiket lain di reservasi ini.</p>
                    </div>
                </div>
            </div>
        </DetailSection>
    );
};

export default DaftarTiket;
