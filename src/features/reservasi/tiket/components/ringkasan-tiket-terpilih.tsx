import type { Ticket } from "../types/tiket";

export default function RingkasanTiketTerpilih({ tickets }: { tickets: Ticket[] }) {
    return (
        <p className="text-sm font-medium tabular-nums">{tickets.length.toLocaleString("id-ID")} tiket dipilih</p>
    );
}
