import { Loader2, Printer } from "lucide-react";
import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCetakTiket, type UseCetakTiketOptions } from "../hooks/use-cetak-tiket";

const CetakTiketModal = (props: UseCetakTiketOptions) => {
    const { open, additionTickets } = props;
    const {
        handleClose,
        handlePrint,
        isBusy,
        isLoading,
        canPrint,
        canRetrySync,
        retrySync,
        printPhase,
        candidatesReady,
        candidateCount,
        remainingQuantity,
        quantityValue,
        changeQuantity,
        isValidQuantity,
    } = useCetakTiket(props);

    return (
        <AppModal
            open={open}
            onClose={handleClose}
            title={additionTickets ? "Cetak Tiket OTS" : "Cetak Tiket"}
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
                        onClick={canRetrySync ? retrySync : handlePrint}
                        disabled={!canPrint && !canRetrySync}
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
                                {canRetrySync
                                    ? "Coba Lagi"
                                    : printPhase === "done" || printPhase === "sync_failed"
                                        ? "Tiket Sudah Dikirim"
                                        : printPhase === "unknown"
                                            ? "Status Pengiriman Belum Pasti"
                                            : `Cetak ${candidatesReady ? candidateCount : 0} Tiket`}
                            </>
                        )}
                    </Button>
                </div>
            }
        >
            <div className="space-y-5">
                {additionTickets ? (
                    <p className="text-sm font-medium">
                        {additionTickets.length.toLocaleString("id-ID")} tiket OTS.
                    </p>
                ) : remainingQuantity > 0 && (
                    <div className="space-y-2">
                        <Label htmlFor="ticket-print-quantity">Jumlah tiket yang akan dicetak</Label>
                        <Input
                            id="ticket-print-quantity"
                            type="number"
                            min={1}
                            max={remainingQuantity}
                            step={1}
                            value={quantityValue}
                            onChange={(event) => changeQuantity(event.target.value)}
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
                ) : (!candidatesReady || candidateCount === 0) && (isValidQuantity || remainingQuantity === 0) && (
                    <p className="text-sm text-muted-foreground">
                        {remainingQuantity > 0
                            ? "Tiket untuk dicetak belum tersedia. Buka kembali modal untuk mencoba lagi."
                            : "Tidak ada tiket yang perlu dicetak."}
                    </p>
                )}

                <p className="text-xs leading-relaxed text-muted-foreground">
                    {additionTickets
                        ? "Riwayat penambahan diperbarui setelah aplikasi printer menerima tiket dan SRO mengonfirmasi status cetaknya."
                        : "Pastikan aplikasi printer sudah berjalan di laptop ini sebelum menekan tombol Cetak. Request yang diterima aplikasi printer belum tentu berarti hasil cetak fisik berhasil."}
                </p>
            </div>
        </AppModal>
    );
};

export default CetakTiketModal;
