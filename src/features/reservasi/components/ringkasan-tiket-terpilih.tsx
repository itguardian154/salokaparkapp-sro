import { useState } from "react";
import TablePagination from "@/components/data-table/table-pagination";
import type { Ticket } from "../service/tiket-service";

const pageSize = 10;

export default function RingkasanTiketTerpilih({ tickets }: { tickets: Ticket[] }) {
    const [page, setPage] = useState(1);
    const from = (page - 1) * pageSize;
    const to = Math.min(from + pageSize, tickets.length);

    return (
        <>
            <p className="text-sm font-medium">{tickets.length.toLocaleString("id-ID")} tiket dipilih</p>
            <details className="rounded-lg border px-3 py-2 text-sm">
                <summary className="cursor-pointer font-medium">Lihat tiket terpilih</summary>
                <ul className="mt-2 max-h-60 divide-y overflow-y-auto">
                    {tickets.slice(from, to).map((ticket) => (
                        <li key={ticket.id} className="py-2">
                            <p className="font-medium">{ticket.product_name}</p>
                            <p className="break-all text-xs text-muted-foreground">{ticket.barcode} · #{ticket.id}</p>
                        </li>
                    ))}
                </ul>
                {tickets.length > pageSize && (
                    <TablePagination
                        currentPage={page}
                        lastPage={Math.ceil(tickets.length / pageSize)}
                        fromPage={from + 1}
                        toPage={to}
                        totalData={tickets.length}
                        onPrev={() => setPage(page - 1)}
                        onNext={() => setPage(page + 1)}
                    />
                )}
            </details>
        </>
    );
}
