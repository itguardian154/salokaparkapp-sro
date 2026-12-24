import type { Ticket } from "./tiket";

export type TicketAdditionTransaction = {
  id: number;
  quantity?: number | string | null;
  tickets_count?: number | string | null;
  tickets?: Partial<Pick<Ticket, "is_printed">>[] | null;
  created_at?: string | null;
};

export type TicketAdditionPayment = {
  payment_date: string;
  payment_method_id: number;
  payment_method: string;
  amount: number;
};

export type CreateTicketAdditionPayload = {
  quantity: number;
  payments: TicketAdditionPayment[];
};

export type TicketAdditionResponse<T = unknown> = {
  success?: boolean;
  message?: string;
  error?: string;
  errors?: Record<string, string | string[]>;
  data?: T;
};

export type TicketAdditionResult = {
  id: number;
  sales_order_id: number | null;
  quantity: number;
  tickets: (Ticket & { sales_order_ticket_addition_id: number | null })[];
};

export type TicketAdditionPreviewData = {
  quantity?: number;
  unit_price?: number | string;
  total_amount?: number | string;
  paid_amount?: number | string | null;
  remaining_amount?: number | string | null;
  payment_status?: "partially_paid" | "paid" | null;
};

export type TicketAdditionPreview = {
  payload: CreateTicketAdditionPayload;
  data?: TicketAdditionPreviewData;
};
