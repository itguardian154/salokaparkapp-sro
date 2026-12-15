type RescheduleSummary = {
  reschedule_number: string;
  status: string;
  status_label: string;
  sales_order: {
    sales_order_number: string | null;
    customer_name: string | null;
  } | null;
};

export type RescheduleRecord = RescheduleSummary & {
  id: number;
  sales_order_id: number;
  tickets_count?: number | null;
  requested_date: string;
  sales_order: (NonNullable<RescheduleSummary["sales_order"]> & {
    arrival_date?: string | null;
  }) | null;
};

type RescheduleTicket = {
  reschedule_id: string | number;
  sales_order_ticket_id: string | number;
  previous_date: string | null;
  requested_date: string | null;
  status: string;
  status_label: string;
  ticket: {
    barcode: string;
    product_name: string;
  } | null;
};

export type RescheduleDetail = RescheduleSummary & {
  id: string | number;
  requested_date: string | null;
  reason: string | null;
  created_at: string | null;
  tickets: RescheduleTicket[];
};

export type RescheduleListResponse = {
  data: RescheduleRecord[];
  meta: {
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
  };
};

export type RescheduleQueryParams = {
  page: number;
  per_page: number;
  "filter[search]"?: string;
  "filter[status]"?: string;
};

export type RescheduleTicketsPayload = {
  date_plan: string;
  mode: "selected";
  ticket_ids: number[];
};

export type ReschedulePreviewRow = {
  key: string;
  productName: string;
  previousDate: string | null;
  count: number;
};
