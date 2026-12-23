import type { MealVoucherValue } from "@/features/reservasi/types/reservasi";

export type RefundStatus = string;

export type SearchableOptions<T> = {
  items: T[];
  search: string;
  onSearchChange: (value: string) => void;
  loading: boolean;
  error: string | null;
};

// ======================================================
// USER
// ======================================================

export type RefundUser = {
  id: number;
  employee_id: string;
  name: string;
  email: string | null;
  whatsapp_number: string | null;
  position: string | null;
};

// ======================================================
// PROOF
// ======================================================

export type RefundProof = {
  name: string | null;
  mime_type: string | null;
  size: number;
  url: string;
  uploaded_by: number | null;
  uploaded_at: string | null;
};

// ======================================================
// ACTIVITY
// ======================================================

export type RefundActivity = {
  id: string;
  description: string;
  log_name: string;
  event: string | null;
  action_label: string | null;
  properties: unknown;

  subject: {
    id: string;
    type: string;
  } | null;

  user: {
    id: string;
    name: string;
    email: string;
  } | null;

  changes: {
    before: unknown;
    after: unknown;
    items?: {
      key: string;
      label: string;
      before: unknown;
      after: unknown;
    }[];
  };

  created_at: string | null;
  created_at_human: string | null;
};

// ======================================================
// APPROVAL
// ======================================================

export type RefundApprovalRecord = {
  id: number;
  action: string;
  from_status: string | null;
  to_status: string | null;
  employee_name: string | null;
  department: string | null;
  sub_department: string | null;
  grade: string | null;
  position: string | null;
  created_at: string;
};

// ======================================================
// PAYMENT
// ======================================================

export type RefundPayment = {
  id: number;
  invoice_id: number;
  payment_number: string | null;
  status: string;
  status_label: string;
  payment_date: string | null;
  payment_type: string;
  payment_method: string;
  account_holder_name: string | null;
  from_bank: string | null;
  to_bank: string | null;
  amount: string;
  proof_of_payment: string | null;
  notes: string | null;
  created_by: number | null;
  created_at: string | null;
};

// ======================================================
// SALES ORDER ITEM
// ======================================================

export type RefundSalesOrderItem = {
  id: number;
  invoice_item_id: number | null;
  product_id: number;
  category_id: number | null;
  product_code: string | null;
  product_name: string;
  product_description: string | null;
  quantity: number;
  bonus_quantity: number;
  unit_price: number;
  is_price_override: boolean;
  discount_amount: number;
  subtotal: number;
  total_amount: number;
  notes: string | null;
  status: string;
  status_label: string;
};

// ======================================================
// SALES ORDER TICKET
// ======================================================

export type RefundSalesOrderTicket = {
  id: number;
  sales_order_id: number;
  sales_order_detail_id: number;
  product_id: number;
  product_name: string;
  is_bonus: boolean;
  barcode: string;
  date: string | null;
  date_plan: string | null;
  is_reschedule: boolean;
  status: string;
  is_printed: boolean;
  printed_at: string | null;
  date_used: string | null;
  created_at: string | null;

  sales_order?: {
    id: number;
    sales_order_number: string | null;
    invoice_number: string | null;
    customer_name: string | null;
    arrival_date: string | null;
  } | null;
};

// ======================================================
// SHOPPING VOUCHER
// ======================================================

export type RefundShoppingVoucher = {
  name: string;
  pecahan: string;
  quantity: string;
};

// ======================================================
// EVENT ORDER
// ======================================================

export type RefundEventOrder = {
  id: number;
  sales_order_id: number;

  department_id: string | null;
  department_name: string | null;

  sub_department_id: string | null;
  sub_department_name: string | null;

  description: string | null;

  // Refund information
  is_refund: boolean;
  refund_amount: number | null;
  refund_bank_name: string | null;
  refund_bank_branch: string | null;
  refund_account_number: string | null;
  refund_account_name: string | null;
  refund_account_phone: string | null;

  // Product information
  product_id: number | null;
  product_code: string | null;
  product_description: string | null;
  quantity: number | null;
  unit_price: number | null;
  total_price: number | null;

  // Voucher information
  shopping_voucher: RefundShoppingVoucher[] | null;
  voucher_tour_leader: number | null;
  meal_voucher: MealVoucherValue;

  // Schedule information
  ticket_print_date: string | null;
  serving_time: string | null;
  start_at: string | null;
  end_at: string | null;

  // Status
  status: string;
  status_label: string;

  // Received information
  received_by: number | null;
  received_at: string | null;

  // Timestamp
  created_by: number | null;
  created_at: string | null;
  updated_at: string | null;
};

// ======================================================
// EVENT ORDER PROGRESS
// ======================================================

export type RefundEventOrderProgress = {
  final_count: number;
  total_count: number;
  remaining_count: number;
  final_event_orders: RefundEventOrder[];
};

// ======================================================
// INVOICE ATTACHMENT
// ======================================================

export type RefundInvoiceAttachment = {
  id: number;
  name: string | null;
  mime_type: string | null;
  size: number | null;
  url: string;
};

// ======================================================
// INVOICE ITEM
// ======================================================

export type RefundInvoiceItem = {
  id: number;
  product_id: number | null;
  category_id: number | null;
  product_code: string | null;
  product_name: string;
  product_description: string | null;
  quantity: string;
  bonus_quantity: string;
  unit_price: string;
  is_price_override: boolean;
  discount_amount: string;
  subtotal: string;
  total_amount: string;
  notes: string | null;
  status: string;
  status_label: string;
};

// ======================================================
// INVOICE
// ======================================================

export type RefundInvoice = {
  id: number;
  invoice_number: string;

  // Customer
  customer_id: number | null;
  customer_name: string | null;
  customer_address: string | null;
  customer_city: string | null;
  customer_province: string | null;
  customer_phone: string | null;
  customer_contact_person: string | null;

  // Sales person
  sales_person_id: string | null;
  sales_person_name: string | null;

  // Partner
  partner_id: number | null;
  partner_name: string | null;
  partner_city: string | null;
  partner_province: string | null;
  partner_phone: string | null;
  partner_contact_person: string | null;
  partner_association_name: string | null;

  // Partner branch
  partner_branch_id: number | null;
  partner_branch_name: string | null;
  partner_branch_city: string | null;
  partner_branch_province: string | null;
  partner_branch_phone: string | null;
  partner_branch_contact_person: string | null;

  // Segment
  segment_id: number | null;
  segment_name: string | null;
  segment_detail_id: number | null;
  segment_detail_name: string | null;
  sub_segment_detail_id: number | null;
  sub_segment_detail_name: string | null;
  segment_option_id: number | null;
  segment_option_name: string | null;

  // Schedule
  invoice_date: string | null;
  booking_type: string;
  arrival_date: string | null;

  // Amount
  subtotal: string;
  discount_amount: string;
  total_amount: string;
  total_ticket: number;
  paid_amount: string;
  remaining_amount: string;

  // Status
  payment_status: string;
  status: string;
  status_label: string;
  notes: string | null;

  // Timestamp
  created_at: string | null;
  updated_at: string | null;

  // Relations
  attachments: RefundInvoiceAttachment[];
  items: RefundInvoiceItem[];
  payments: RefundPayment[];
  sales_order?: Partial<RefundSalesOrder> | null;
  activities: RefundActivity[];
  approvals: RefundApprovalRecord[];
};

// ======================================================
// SALES ORDER
// ======================================================

export type RefundSalesOrder = {
  id: number;
  invoice_id: number | null;
  invoice_number: string | null;
  sales_order_number: string;
  booking_type: string;

  // Customer
  customer_id: number | null;
  customer_name: string | null;
  customer_address: string | null;

  // Sales person
  sales_person_id: string | null;
  sales_person_name: string | null;

  // Partner
  partner_id: number | null;
  partner_name: string | null;
  partner_branch_id: number | null;
  partner_branch_name: string | null;

  // Segment
  segment_id: number | null;
  segment_name: string | null;
  segment_detail_id: number | null;
  segment_detail_name: string | null;
  sub_segment_detail_id: number | null;
  sub_segment_detail_name: string | null;
  segment_option_id: number | null;
  segment_option_name: string | null;

  // Schedule
  sales_order_date: string | null;
  arrival_date: string | null;
  access_tour_leader: number;
  arrival_type: string;
  arrival_time: string | null;

  // Amount
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  paid_amount: number;
  payment_status: string;

  // Ticket information
  created_tickets_count?: number;
  uncreated_tickets_count?: number;
  total_ticket_count: number;
  ticket_printed_count: number;
  ticket_used_count: number;
  ticket_rescheduled_count?: number;
  ticket_rescheduled_printed_count?: number;
  ticket_addition_total?: number;

  // Backward compatibility
  ticket_created_count?: number;

  // Status
  status: string;
  status_label: string;
  notes: string | null;

  // Timestamp
  created_at: string | null;
  updated_at: string | null;

  // Relations
  sales_person: RefundUser | null;

  items?: RefundSalesOrderItem[];
  tickets?: RefundSalesOrderTicket[];
  event_orders?: RefundEventOrder[];
  event_order_progress?: RefundEventOrderProgress;
  invoice?: RefundInvoice | null;
  payments?: RefundPayment[];
  activities?: RefundActivity[];
  approvals?: RefundApprovalRecord[];
};

// ======================================================
// REFUND RECORD
// ======================================================

export type RefundRecord = {
  id: number;
  refund_number: string | null;

  // Relations ID
  sales_order_id: number;
  event_order_id: number | null;

  // Account information
  account_name: string | null;
  account_number: string | null;
  account_phone: string | null;

  // Bank information
  bank_name: string | null;
  bank_branch: string | null;

  // Refund information
  refund_amount: number;
  status: RefundStatus;
  status_label?: string | null;

  // Approval information
  approved_at: string | null;
  approved_by_employee_id: string | null;

  // Proof information
  proof: RefundProof | null;

  // Relations
  sales_order: RefundSalesOrder | null;
  event_order: RefundEventOrder | null;
  uploaded_by_user: RefundUser | null;

  // Timestamp
  created_at: string | null;
  updated_at: string | null;
};

// ======================================================
// REFUND DETAIL
// ======================================================

export type RefundDetail = Omit<
  RefundRecord,
  "refund_number"
> & {
  refund_number?: RefundRecord["refund_number"];

  activities?: RefundActivity[];
  approvals?: RefundApprovalRecord[];
};

// ======================================================
// REFUND DETAIL RESPONSE
// ======================================================

export type RefundDetailResponse = {
  data: RefundDetail;
};

// ======================================================
// UPDATE REFUND PAYLOAD
// ======================================================

export type UpdateRefundPayload = Pick<
  RefundRecord,
  | "refund_amount"
  | "bank_name"
  | "bank_branch"
  | "account_number"
  | "account_name"
  | "account_phone"
>;

// ======================================================
// PAGINATION
// ======================================================

export type RefundPaginationLink = {
  url: string | null;
  label: string;
  page?: number | null;
  active: boolean;
};

// ======================================================
// REFUND LIST RESPONSE
// ======================================================

export type RefundListResponse = {
  data: RefundRecord[];

  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };

  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    links: RefundPaginationLink[];
    path: string;
    per_page: number;
    to: number | null;
    total: number;
  };
};

// ======================================================
// FILTER
// ======================================================

export type RefundFilter = {
  sales_order_id: string;
  event_order_id: string;
  status: string;
};

export type RefundFilters = {
  filter: RefundFilter;
};

// ======================================================
// QUERY PARAMS
// ======================================================

export type RefundQueryParams = {
  page: number;
  per_page: number;
  "filter[search]"?: string;
  "filter[sales_order_id]"?: string;
  "filter[event_order_id]"?: string;
  status?: string;
};
