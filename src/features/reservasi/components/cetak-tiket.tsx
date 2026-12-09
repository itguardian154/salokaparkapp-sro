import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
    Loader2,
    Printer,
} from "lucide-react";

import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";

import { useTiket } from "../hooks/use-tiket";
import { PrinterConnectionError, usePrinter } from "../hooks/use-printer";
import { checkPrinterConnection } from "../service/printer-service";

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
    | "checking"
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
        tandaiSudahDicetak,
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
                ticket.is_reschedule
                    ? ticket.date_plan ?? ticket.date
                    : ticket.date ?? ticket.date_plan,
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
        printing ||
        printPhase === "checking" ||
        printPhase === "sending" ||
        printPhase === "syncing";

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

    const handlePrint = async () => {
        if (printLockRef.current || !canPrint) return;

        // Snapshot batch yang akan dikirim ke printer.
        const payload = [...printerPayload];

        printLockRef.current = true;
        setPrintPhase("checking");

        try {
            await checkPrinterConnection();
        } catch {
            printLockRef.current = false;
            setPrintPhase("idle");
            toast.add({
                title: "Gagal terhubung ke aplikasi printer",
                description: "Pastikan aplikasi printer sudah berjalan dan dapat dijangkau, lalu coba lagi.",
                type: "warning",
            });
            return;
        }

        setPrintPhase("sending");
        try {
            await cetakTiket(payload);
        } catch (err) {
            const connectionFailed = err instanceof PrinterConnectionError;
            if (connectionFailed) {
                printLockRef.current = false;
            }
            setPrintPhase(connectionFailed ? "idle" : "unknown");

            const message =
                err instanceof Error ? err.message : "Request printer gagal.";

            toast.add({
                title: connectionFailed
                    ? "Gagal terhubung ke aplikasi printer"
                    : "Hasil pengiriman tiket belum dapat dipastikan",
                description: `${message} Periksa antrian printer dan hasil cetak sebelum mencoba kembali.`,
                type: "warning",
            });
            return;
        }

        toast.add({ title: "Tiket dikirim ke printer.", type: "success" });
        setPrintPhase("syncing");

        let statusConfirmed = false;
        try {
            const result = await tandaiSudahDicetak(payload.map(({ id }) => id));
            statusConfirmed = Number(result?.sales_order_id) === salesOrderId;
        } catch {
            // Request dapat gagal setelah backend memperbarui status tiket.
        }

        if (!statusConfirmed) {
            toast.add({
                title: "Status cetak batch belum terkonfirmasi",
                description: "Periksa hasil cetak dan status tiket sebelum mencetak lagi.",
                type: "error",
            });
        }

        try {
            await onSuccess?.();
        } catch {
            setPrintPhase("sync_failed");
            toast.add({
                title: "Gagal memperbarui detail reservasi",
                description: "Periksa hasil cetak dan muat ulang data reservasi sebelum mengirim tiket kembali.",
                type: "error",
            });
            return;
        }

        if (!statusConfirmed || !onSuccess) {
            setPrintPhase(statusConfirmed ? "done" : "sync_failed");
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
            className="max-w-lg"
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
                                    : printPhase === "checking"
                                        ? "Memeriksa Printer..."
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

                {isLoading ? (
                    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin text-primary" />
                        Menyiapkan tiket untuk dicetak...
                    </p>
                ) : (!candidatesReady || printerPayload.length === 0) && (isValidQuantity || remainingQuantity === 0) && (
                    <p className="text-sm text-muted-foreground">
                        {remainingQuantity > 0
                            ? "Tiket untuk dicetak belum tersedia. Buka kembali modal untuk mencoba lagi."
                            : "Tidak ada tiket yang perlu dicetak."}
                    </p>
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
