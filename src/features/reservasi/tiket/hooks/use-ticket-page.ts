import { useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { getSalesOrderTickets } from "../service/tiket-service";
import type { Ticket } from "../types/tiket";
import { getTicketErrorMessage } from "../utils/ticket-error";

export function useTicketPage(salesOrderId: number, salesOrderNumber: string, ticketCreatedCount: number) {
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [loadedOrderId, setLoadedOrderId] = useState<number | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ from: 0, to: 0, total: 0, lastPage: 1, pageSize: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        const fetchTickets = async () => {
            try {
                if (!salesOrderNumber.trim()) {
                    throw new Error("Nomor Sales Order tidak ditemukan.");
                }
                const response = await getSalesOrderTickets(salesOrderNumber, page, controller.signal);
                if (controller.signal.aborted) return;

                const orderTickets = response.tickets.filter((ticket) =>
                    Number(ticket.sales_order_id) === salesOrderId,
                );

                setTickets([...new Map(orderTickets.map((ticket) =>
                    [ticket.id, ticket] as const,
                )).values()]);
                setPagination((current) => {
                    const pageSize = response.perPage ?? (page === 1 ? response.tickets.length : current.pageSize);
                    const offset = (page - 1) * pageSize;
                    const to = response.to ?? (orderTickets.length ? offset + orderTickets.length : 0);
                    const total = response.total ?? Math.max(ticketCreatedCount, to);
                    return {
                        pageSize,
                        from: response.from ?? (orderTickets.length ? offset + 1 : 0),
                        to,
                        total,
                        lastPage: response.lastPage ?? (pageSize ? Math.max(1, Math.ceil(total / pageSize)) : 1),
                    };
                });
                setLoadedOrderId(salesOrderId);
            } catch (err) {
                if (!controller.signal.aborted) {
                    toast.add({
                        title: "Gagal memuat daftar tiket",
                        description: getTicketErrorMessage(err, "Daftar tiket belum tersedia."),
                        type: "error",
                    });
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        void fetchTickets();
        return () => controller.abort();
    }, [loadAttempt, salesOrderId, salesOrderNumber, page, ticketCreatedCount]);

    const reloadTicketPage = () => {
        setLoadedOrderId(null);
        setLoading(true);
        setLoadAttempt((attempt) => attempt + 1);
    };

    const changeTicketPage = (nextPage: number) => {
        setLoading(true);
        setLoadedOrderId(null);
        setPage(nextPage);
    };

    const markTicketsUnprinted = (ids: ReadonlySet<Ticket["id"]>) => {
        setTickets((current) => current.map((ticket) =>
            ids.has(ticket.id) ? { ...ticket, is_printed: false, printed_at: null } : ticket,
        ));
    };

    return {
        tickets,
        pagination,
        page,
        loading,
        ready: loadedOrderId === salesOrderId && !loading,
        reloadTicketPage,
        changeTicketPage,
        markTicketsUnprinted,
    };
}
