import type { Ticket } from "../types/tiket";

export function getTicketVisitDate(ticket: Ticket): string | null {
    return ticket.is_reschedule
        ? ticket.date_plan ?? ticket.date
        : ticket.date ?? ticket.date_plan;
}
