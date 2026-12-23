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
  group_name: string | null;
}

export interface TicketQuantityPayload {
  quantity: number;
}

interface TicketPagination {
  per_page?: number;
  from?: number | null;
  to?: number | null;
  total?: number;
  last_page?: number;
}

export interface TicketListPage extends TicketPagination {
  data: Ticket[];
  meta?: TicketPagination;
}

export interface TicketErrorResponse {
  message?: string;
  error?: string;
  errors?: Record<string, string | string[]>;
}

export interface CreateTicketsResponse extends TicketErrorResponse {
  data?: {
    sales_order_id: number;
  } | null;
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
