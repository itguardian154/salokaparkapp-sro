import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { ReservasiDetailView } from "../../hooks/use-detail-reservasi";
import type { TicketStatusSummary } from "../types/tiket";

interface UseReservasiTiketOptions {
    id?: string;
    detail: ReservasiDetailView | null;
    setDetail: Dispatch<SetStateAction<ReservasiDetailView | null>>;
    refreshDetail: (signal?: AbortSignal) => Promise<void>;
}

export function useReservasiTiket({ id, detail, setDetail, refreshDetail }: UseReservasiTiketOptions) {
    const [ticketListVersion, setTicketListVersion] = useState(0);

    const refreshTickets = useCallback(async (summary?: TicketStatusSummary) => {
        if (summary) {
            setDetail((current) => current && Number(current.id) === Number(id)
                ? {
                    ...current,
                    ticket_created_count: summary.ticket_created_count,
                    ticket_printed_count: summary.ticket_printed_count,
                    ticket_used_count: summary.ticket_used_count,
                }
                : current);
        } else {
            await refreshDetail();
        }
        setTicketListVersion((version) => version + 1);
    }, [id, refreshDetail, setDetail, setTicketListVersion]);

    const orderedTicketQuantity = useMemo(() => {
        const items = detail?.items ?? [];
        const ticketItems = items.some((item) => item.is_ticket != null)
            ? items.filter((item) => item.is_ticket === true)
            : items;
        return ticketItems.reduce(
            (total, item) => total + (Number(item.quantity) || 0),
            0,
        );
    }, [detail?.items]);

    const apiTotalTicketCount = Number(
        detail?.total_ticket_count ?? 0,
    );

    // Asumsi: count 0/null dari API berarti kuota belum tersedia.
    // Gunakan quantity pesanan agar Buat Tiket tetap muncul sebelum generate.
    const totalTicketCount =
        apiTotalTicketCount === 0
            ? orderedTicketQuantity
            : apiTotalTicketCount;

    const ticketCreatedCount = Number(
        detail?.ticket_created_count ?? 0,
    );

    const ticketPrintedCount = Number(
        detail?.ticket_printed_count ?? 0,
    );

    const remainingCreateCount = Math.max(
        0,
        detail?.uncreated_ticket_count ?? (totalTicketCount - ticketCreatedCount),
    );

    const remainingPrintCount = Math.max(
        ticketCreatedCount - ticketPrintedCount,
        0,
    );

    const showCreateTicket = remainingCreateCount > 0;

    const showPrintTicket = remainingPrintCount > 0;

    const refreshCreatedTickets = (signal?: AbortSignal) => refreshDetail(signal).finally(() => {
        if (!signal?.aborted) setTicketListVersion((version) => version + 1);
    });

    return {
        totalTicketCount,
        ticketCreatedCount,
        ticketPrintedCount,
        remainingCreateCount,
        showCreateTicket,
        showPrintTicket,
        ticketListVersion,
        refreshTickets,
        refreshCreatedTickets,
    };
}
