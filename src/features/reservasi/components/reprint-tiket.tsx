import { Loader2, RotateCcw } from "lucide-react";

import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import type { Ticket } from "../service/tiket-service";
import RingkasanTiketTerpilih from "./ringkasan-tiket-terpilih";

interface ReprintTiketModalProps {
    tickets: Ticket[];
    submitting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export default function ReprintTiketModal({ tickets, submitting, onClose, onConfirm }: ReprintTiketModalProps) {
    return (
        <AppModal
            open
            onClose={onClose}
            title="Konfirmasi Cetak Ulang"
            icon={<RotateCcw size={18} />}
            className="max-w-lg"
            footer={
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Kembali</Button>
                    <Button type="button" variant="amberBorder" onClick={onConfirm} disabled={submitting}>
                        {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                        {submitting ? "Mereset Status..." : "Siapkan Cetak Ulang"}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                <RingkasanTiketTerpilih tickets={tickets} />
                <p className="text-sm text-muted-foreground">
                    Status tiket terpilih akan diubah menjadi Belum Dicetak. Gunakan tombol Cetak Tiket untuk mengirimnya ke printer.
                </p>
            </div>
        </AppModal>
    );
}
