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
    customer_id?: number | string | null;
    arrival_date?: string | null;
  }) | null;
};

export type RescheduleCreatedBy = {
  employee_id: string;
  name: string;
};

export type RescheduleApproval = {
  id: number;
  action: string;
  from_status: string | null;
  to_status: string | null;
  employee_name: string | null;
  department: string | null;
  sub_department: string | null;
  grade: string | null;
  position: string | null;
  created_at: string | null;
};

export type RescheduleTicket = {
  id: number;
  reschedule_detail_id: number;
  barcode: string;
  product_name: string;
  previous_date: string | null;
  requested_date: string | null;
  status: string;
};

export type RescheduleDetail = RescheduleSummary & {
  id: number;
  sales_order_id: number;
  sales_order: (NonNullable<RescheduleSummary["sales_order"]> & {
    id: number;
  }) | null;
  requested_date: string | null;
  reason: string | null;
  created_by: RescheduleCreatedBy | null;
  created_at: string | null;
  approvals: RescheduleApproval[];
  tickets: RescheduleTicket[];
};

export type RescheduleDetailResponse = {
  data: RescheduleDetail;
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
