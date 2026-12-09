import axios from "axios";
import API_URLS from "@/config/env";

// ==============================
// TYPES
// ==============================

export interface Ticket {
  id: number;
  sales_order_id: number;
  sales_order_detail_id: number;
  product_id: number;
  product_name: string;
  is_bonus: boolean;
  barcode: string;
  date: string | null;
  date_plan: string | null;
  is_reschedule?: boolean;
  status: string;
  is_printed: boolean;
  printed_at: string | null;
  date_used: string | null;
  created_at: string | null;
}

export interface TicketQuantityPayload {
  quantity: number;
}

export interface RescheduleTicketsPayload {
  date_plan: string;
  mode: "selected";
  ticket_ids: number[];
}

interface TicketPagination {
  per_page?: number;
  from?: number | null;
  to?: number | null;
  total?: number;
  last_page?: number;
}

interface TicketListPage extends TicketPagination {
  data: Ticket[];
  meta?: TicketPagination;
}

export interface CreateTicketsResponse {
  message: string;
  data: {
    sales_order_id: number;
  };
}

export interface PrintCandidatesResponse {
  data: {
    sales_order_id: number;
    requested_count: number;
    available_count: number;
    tickets: Ticket[];
  };
}

export type TicketStatusSummary = {
  ticket_created_count: number;
  ticket_printed_count: number;
  ticket_used_count: number;
};

export interface ResetPrintedStatusResponse {
  message: string;
  data: {
    sales_order_id: number;
    reset_count: number;
    ticket_ids: Record<string, number> | number[];
    summary?: TicketStatusSummary;
  };
}

// ==============================
// AUTH HEADERS
// ==============================

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token autentikasi tidak ditemukan.");
  }

  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
};

// ==============================
// LIST TICKETS
// ==============================

export const getSalesOrderTickets = async (
  salesOrderNumber: string,
  page: number,
  signal?: AbortSignal,
) => {
  const { data: response } = await axios.get<
    Omit<TicketListPage, "data"> & { data: Ticket[] | TicketListPage }
  >(`${API_URLS.sro}sales-order-tickets`, {
    headers: getAuthHeaders(),
    params: { "filter[sales_order_number]": salesOrderNumber.trim(), page },
    signal,
  });

  const result = Array.isArray(response.data) ? response : response.data;
  if (!Array.isArray(result?.data)) {
    throw new Error("Format daftar tiket dari SRO tidak sesuai.");
  }

  return {
    tickets: result.data,
    perPage: result.meta?.per_page ?? result.per_page,
    from: result.meta?.from ?? result.from,
    to: result.meta?.to ?? result.to,
    total: result.meta?.total ?? result.total,
    lastPage: result.meta?.last_page ?? result.last_page,
  };
};

export const isPrintedAndUnused = (ticket: Ticket) =>
  ticket.is_printed === true && ticket.date_used == null;

export const getUnusedSalesOrderTickets = async (
  salesOrderId: number,
  salesOrderNumber: string,
  ticketCreatedCount: number,
  signal: AbortSignal,
): Promise<Ticket[]> => {
  if (!salesOrderNumber.trim()) throw new Error("Nomor Sales Order tidak ditemukan.");

  const firstPage = await getSalesOrderTickets(salesOrderNumber, 1, signal);
  const pageSize = firstPage.perPage ?? firstPage.tickets.length;
  const total = firstPage.total ?? ticketCreatedCount;
  const lastPage = firstPage.lastPage ?? (pageSize > 0 ? Math.ceil(total / pageSize) : 1);
  const candidates = new Map<number, Ticket>();

  const collectCandidates = (tickets: Ticket[]) => {
    for (const ticket of tickets) {
      if (Number(ticket.sales_order_id) === salesOrderId && ticket.date_used == null) {
        candidates.set(ticket.id, ticket);
      }
    }
  };

  collectCandidates(firstPage.tickets);
  const pagesPerBatch = 4;
  for (let page = 2; page <= lastPage; page += pagesPerBatch) {
    const count = Math.min(pagesPerBatch, lastPage - page + 1);
    const results = await Promise.allSettled(Array.from({ length: count }, (_, offset) =>
      getSalesOrderTickets(salesOrderNumber, page + offset, signal),
    ));
    for (const result of results) {
      if (result.status === "rejected") throw result.reason;
      collectCandidates(result.value.tickets);
    }
  }

  return [...candidates.values()];
};

// ==============================
// CREATE TICKETS
// ==============================

export const createTickets = async (
  salesOrderId: number,
  payload: TicketQuantityPayload,
): Promise<CreateTicketsResponse> => {
  const response = await axios.post<CreateTicketsResponse>(
    `${API_URLS.sro}sales-orders/${salesOrderId}/create-tickets`,
    payload,
    {
      headers: getAuthHeaders(),
    },
  );

  return response.data;
};

// ==============================
// GET PRINT CANDIDATES
// ==============================

export const getPrintCandidates = async (
  salesOrderId: number,
  payload: TicketQuantityPayload,
): Promise<PrintCandidatesResponse> => {
  const response = await axios.post<PrintCandidatesResponse>(
    `${API_URLS.sro}sales-orders/${salesOrderId}/tickets/print-candidates`,
    payload,
    {
      headers: getAuthHeaders(),
    },
  );

  return response.data;
};

// ==============================
// MARK TICKETS AS PRINTED
// ==============================

export const markTicketsPrinted = async (salesOrderId: number, ticketIds: number[]) => {
  const response = await axios.post<{ data: { sales_order_id: number } }>(
    `${API_URLS.sro}sales-orders/${salesOrderId}/tickets/printed`,
    { ticket_ids: ticketIds },
    { headers: getAuthHeaders() },
  );

  return response.data.data;
};

export const resetPrintedStatus = async (
  salesOrderId: number,
  ticketIds: number[],
): Promise<ResetPrintedStatusResponse> => {
  const response = await axios.post<ResetPrintedStatusResponse>(
    `${API_URLS.sro}sales-orders/${salesOrderId}/tickets/reset-printed-status`,
    { ticket_ids: ticketIds },
    {
      headers: getAuthHeaders(),
    },
  );

  return response.data;
};

export const rescheduleTickets = async (
  salesOrderId: number,
  payload: RescheduleTicketsPayload,
): Promise<void> => {
  const { data } = await axios.put<{ message?: string; success?: boolean }>(
    `${API_URLS.sro}sales-orders/${salesOrderId}/tickets/reschedule`,
    payload,
    { headers: getAuthHeaders() },
  );

  if (data?.success === false) {
    throw new Error(data.message ?? "Perubahan jadwal tiket gagal disimpan.");
  }
};
