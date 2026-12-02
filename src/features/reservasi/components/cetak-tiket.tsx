import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
    Loader2,
    Printer,
    Ticket,
} from "lucide-react";

import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";

import { useTiket } from "../hooks/use-tiket";
import { usePrinter } from "../hooks/use-printer";

import type { Ticket as TicketData } from "../service/tiket-service";
import type { PrinterTicketPayload } from "../service/printer-service";
import type { ReservasiItem } from "../types/reservasi";

interface CetakTiketModalProps {
    open: boolean;
    onClose: () => void;
    salesOrderId: number;
    ticket_created_count: number;
    ticket_printed_count: number;
    items: ReservasiItem[];
    onSuccess?: () => void | Promise<void>;
    mode?: "print" | "reprint";
}

type PrintPhase =
    | "idle"
    | "sending"
    | "syncing"
    | "sync_failed"
    | "unknown"
    | "done";

const formatTicketDate = (value: string | null): string => {
    if (!value) return "-";

    const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (dateOnly) {
        return `${dateOnly[3]}-${dateOnly[2]}-${dateOnly[1]}`;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(date);
};

const formatRupiah = (
    value: number | null | undefined,
): string => {
    if (
        value === null ||
        value === undefined ||
        Number.isNaN(Number(value))
    ) {
        return "-";
    }

    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(value));
};

const CetakTiketModal = ({
    open,
    onClose,
    salesOrderId,
    ticket_created_count,
    ticket_printed_count,
    items,
    onSuccess,
}: CetakTiketModalProps) => {
    const {
        ambilKandidatCetak,
    } = useTiket(salesOrderId);

    const {
        printing,
        cetakTiket,
    } = usePrinter();

    const [loadingCandidates, setLoadingCandidates] = useState(false);

    // Ref mengunci klik secara sinkron sebelum React melakukan render ulang.
    const printLockRef = useRef(false);
    const [printPhase, setPrintPhase] = useState<PrintPhase>("idle");
    const [candidates, setCandidates] = useState<{
        key: string;
        tickets: TicketData[];
    } | null>(null);
    const [quantityInput, setQuantityInput] = useState<string | null>(null);

    const remainingQuantity = Math.max(
        ticket_created_count - ticket_printed_count,
        0,
    );
    const quantityValue = quantityInput ?? String(remainingQuantity);
    const requestedQuantity = Number(quantityValue);
    const isValidQuantity =
        Number.isInteger(requestedQuantity) &&
        requestedQuantity > 0 &&
        requestedQuantity <= remainingQuantity;

    const candidateKey = `${salesOrderId}:${quantityValue}`;
    const candidatesReady = open && candidates?.key === candidateKey;
    const tickets = useMemo(
        () => candidatesReady ? candidates.tickets : [],
        [candidatesReady, candidates],
    );

    // Mengambil kandidat tiket yang belum dicetak.
    useEffect(() => {
        // Jangan mengambil ulang kandidat dari batch yang sudah dikirim
        // atau yang hasil pengirimannya belum dapat dipastikan.
        if (printLockRef.current) return;

        setCandidates(null);
        if (!open || !isValidQuantity) {
            setLoadingCandidates(false);
            return;
        }

        let cancelled = false;

        const fetchCandidates = async () => {
            try {
                const response = await ambilKandidatCetak(requestedQuantity);
                if (!cancelled) {
                    setCandidates({
                        key: candidateKey,
                        tickets: response.data.tickets ?? [],
                    });
                }
            } catch (err) {
                if (cancelled) return;

                const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
                toast.add({
                    title: "Gagal mengambil daftar tiket",
                    description: typeof message === "string"
                        ? message
                        : err instanceof Error ? err.message : undefined,
                    type: "error",
                });
            } finally {
                if (!cancelled) {
                    setLoadingCandidates(false);
                }
            }
        };

        setLoadingCandidates(true);
        const timeout = window.setTimeout(fetchCandidates, 300);

        return () => {
            cancelled = true;
            window.clearTimeout(timeout);
        };
    }, [open, requestedQuantity, isValidQuantity, candidateKey, ambilKandidatCetak]);

    // Pemetaan harga berdasarkan produk.
    const productPriceMap = useMemo(() => {
        const map = new Map<number, number>();

        items.forEach((item) => {
            map.set(
                Number(item.product_id),
                Number(item.unit_price) || 0,
            );
        });

        return map;
    }, [items]);

    // Konversi data tiket SRO ke format aplikasi printer.
    const printerPayload: PrinterTicketPayload[] = useMemo(() => {
        return tickets.map((ticket: TicketData) => {
            const price = productPriceMap.get(
                Number(ticket.product_id),
            );

            const ticketDate = formatTicketDate(
                ticket.date ?? ticket.date_plan,
            );

            return {
                id: ticket.id,
                barcode: ticket.barcode,
                line1: "SALOKA THEME PARK",
                line2: `Nama Produk: ${ticket.product_name}`,
                line3: `Tanggal: ${ticketDate}`,
                line4: `Harga: ${formatRupiah(price)}`,
                line5: "Terima Kasih",
                line6: "Selamat Menikmati",
            };
        });
    }, [tickets, productPriceMap]);

    const isLoading = loadingCandidates;
    const isBusy =
        printing || printPhase === "sending" || printPhase === "syncing";

    const hasValidCandidates =
        printerPayload.length > 0 &&
        printerPayload.length === requestedQuantity &&
        new Set(printerPayload.map((ticket) => ticket.id)).size ===
            printerPayload.length &&
        new Set(printerPayload.map((ticket) => ticket.barcode)).size ===
            printerPayload.length &&
        printerPayload.every((ticket) => Boolean(String(ticket.barcode ?? "").trim()));

    useEffect(() => {
        if (candidatesReady && !isLoading && printPhase === "idle" && !hasValidCandidates) {
            toast.add({
                title: "Kandidat tiket tidak sesuai",
                description: `Periksa jumlah, ID, dan barcode sebelum mencetak (${printerPayload.length}/${requestedQuantity} tiket).`,
                type: "warning",
            });
        }
    }, [candidatesReady, isLoading, printPhase, hasValidCandidates, printerPayload.length, requestedQuantity]);

    const canPrint =
        !isLoading &&
        !isBusy &&
        isValidQuantity &&
        printPhase === "idle" &&
        candidatesReady &&
        hasValidCandidates;

    // Satu kali percobaan pengiriman untuk instance modal ini.
    // Kegagalan request printer bisa terjadi setelah job diterima.
    const handlePrint = async () => {
        if (printLockRef.current || !canPrint) return;

        // Snapshot batch yang akan dikirim ke printer.
        const payload = [...printerPayload];

        printLockRef.current = true;
        setPrintPhase("sending");

        try {
            await cetakTiket(payload);
        } catch (err) {
            setPrintPhase("unknown");
            const message =
                err instanceof Error ? err.message : "Request printer gagal.";

            toast.add({
                title: "Hasil pengiriman tiket belum dapat dipastikan",
                description: `${message} Periksa antrian printer dan hasil cetak sebelum mencoba kembali.`,
                type: "warning",
            });
            return;
        }

        toast.add({ title: "Tiket dikirim ke printer.", type: "success" });
        if (!onSuccess) {
            setPrintPhase("done");
            return;
        }
        setPrintPhase("syncing");
        try {
            await onSuccess();
        } catch {
            setPrintPhase("sync_failed");
            toast.add({
                title: "Gagal memperbarui detail reservasi",
                description: "Periksa hasil cetak dan muat ulang data reservasi sebelum mengirim tiket kembali.",
                type: "error",
            });
            return;
        }

        setCandidates(null);
        setQuantityInput(null);
        setPrintPhase("idle");
        printLockRef.current = false;
        onClose();
    };

    const handleClose = () => {
        if (isBusy || isLoading) return;

        // Pertahankan status batch yang terkunci saat modal ditutup/dibuka.
        if (!printLockRef.current) {
            setCandidates(null);
            setQuantityInput(null);
        }
        onClose();
    };

    return (
        <AppModal
            open={open}
            onClose={handleClose}
            title="Cetak Tiket"
            icon={<Printer size={18} />}
            className="max-w-2xl"
            footer={
                <div className="flex w-full justify-end gap-2">
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleClose}
                        disabled={isBusy || isLoading}
                    >
                        Tutup
                    </Button>

                    <Button
                        type="button"
                        onClick={handlePrint}
                        disabled={!canPrint}
                        variant="blue"
                        className="gap-2"
                    >
                        {isBusy ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                {printPhase === "syncing"
                                    ? "Memperbarui Status..."
                                    : "Mengirim Tiket..."}
                            </>
                        ) : (
                            <>
                                <Printer className="h-4 w-4" />
                                {printPhase === "done" || printPhase === "sync_failed"
                                    ? "Tiket Sudah Dikirim"
                                    : printPhase === "unknown"
                                        ? "Status Pengiriman Belum Pasti"
                                        : `Cetak ${candidatesReady ? printerPayload.length : 0} Tiket`}
                            </>
                        )}
                    </Button>
                </div>
            }
        >
            <div className="space-y-5">
                {/* Ringkasan tiket */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border bg-slate-50 p-4 dark:bg-slate-900">
                        <p className="text-xs font-medium text-muted-foreground">
                            Total Tiket Dibuat
                        </p>

                        <p className="mt-1 text-2xl font-bold">
                            {ticket_created_count}
                        </p>
                    </div>

                    <div className="rounded-lg border bg-slate-50 p-4 dark:bg-slate-900">
                        <p className="text-xs font-medium text-muted-foreground">
                            Belum Dicetak
                        </p>

                        <p className="mt-1 text-2xl font-bold">
                            {remainingQuantity}
                        </p>
                    </div>
                </div>

                {remainingQuantity > 0 && (
                    <div className="space-y-2">
                        <Label htmlFor="ticket-print-quantity">Jumlah tiket yang akan dicetak</Label>
                        <Input
                            id="ticket-print-quantity"
                            type="number"
                            min={1}
                            max={remainingQuantity}
                            step={1}
                            value={quantityValue}
                            onChange={(event) => {
                                setCandidates(null);
                                setQuantityInput(event.target.value);
                            }}
                            disabled={printPhase !== "idle"}
                            aria-invalid={!isValidQuantity}
                            aria-describedby="ticket-print-quantity-range"
                        />
                        <p id="ticket-print-quantity-range" className="text-xs text-muted-foreground">
                            Masukkan jumlah bulat dari 1 sampai {remainingQuantity} tiket.
                        </p>
                    </div>
                )}

                {/* Loading */}
                {isLoading ? (
                    <div className="flex min-h-36 flex-col items-center justify-center gap-3">
                        <Loader2 className="h-7 w-7 animate-spin text-primary" />

                        <p className="text-sm text-muted-foreground">
                            Mengambil daftar tiket...
                        </p>
                    </div>
                ) : candidatesReady && printerPayload.length > 0 ? (
                    /* Daftar tiket */
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold">
                                Daftar Tiket
                            </p>

                            <span className="text-xs text-muted-foreground">
                                {printPhase === "idle"
                                    ? `${printerPayload.length} tiket kandidat cetak`
                                    : `${printerPayload.length} tiket dalam batch`}
                            </span>
                        </div>

                        <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border p-3">
                            {tickets.map((ticket) => (
                                <div
                                    key={ticket.id}
                                    className="flex items-center gap-3 rounded-md border p-3"
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                                        <Ticket className="h-5 w-5 text-primary" />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold">
                                            {ticket.product_name}
                                        </p>

                                        <p className="truncate text-xs text-muted-foreground">
                                            {ticket.barcode}
                                        </p>
                                    </div>


                                </div>
                            ))}
                        </div>
                    </div>
                ) : (isValidQuantity || remainingQuantity === 0) && (
                    /* Kondisi tiket kosong */
                    <div className="rounded-lg border border-dashed p-8 text-center">
                        <Ticket className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />

                        <p className="text-sm font-medium">
                            {remainingQuantity > 0
                                ? "Kandidat tiket belum tersedia."
                                : "Tidak ada tiket yang perlu dicetak."}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            {remainingQuantity > 0
                                ? "Periksa data atau buka kembali modal untuk mengambil kandidat."
                                : "Semua tiket sudah dicetak atau belum tersedia."}
                        </p>
                    </div>
                )}

                <p className="text-xs leading-relaxed text-muted-foreground">
                    Pastikan aplikasi printer sudah berjalan di laptop ini
                    sebelum menekan tombol Cetak. Request yang diterima aplikasi
                    printer belum tentu berarti hasil cetak fisik berhasil.
                </p>
            </div>
        </AppModal>
    );
};

export default CetakTiketModal;
