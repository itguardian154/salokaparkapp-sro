export type DepositRecord = {
  id: number;
  deposit_number: string;
  customer_id: number | null;
  customer_name: string | null;
  partner_id: number | null;
  partner_name: string | null;
  partner_branch_id: number | null;
  partner_branch_name: string | null;
  balance: string;
  status: string;
  created_at: string | null;
};

export type DepositSource = {
  id: number;
  sales_order_number: string | null;
  source_type: string;
  amount: string;
  status: string;
  status_label: string;
  tickets?: { barcode: string; unit_price: string }[];
  created_at: string | null;
};

export const depositSourceTypeLabels: Record<string, string> = { ticket: "Tiket", reservation: "Reservasi" };

export type DepositAdjustment = {
  id: number;
  type: string;
  transaction_date: string | null;
  quantity: number | null;
  amount: string;
  status: string;
};

export type DepositAdjustmentDetail = {
  id: number;
  deposit_adjustment_id: number;
  voucher_type: string;
  unit_amount: string;
  quantity: number;
  total_amount: string;
  created_at: string | null;
  updated_at: string | null;
};

export type DepositAdjustmentRecord = DepositAdjustment & {
  deposit_id: number;
  deposit_number: string;
  balance_before: string;
  balance_after: string;
  notes: string | null;
  status_label: string;
  created_by: number | null;
  created_at: string | null;
  details: DepositAdjustmentDetail[];
};

export type DepositVoucherType = "FOOD";

export const depositAdjustmentTypeLabels: Record<string, string> = {
  VOUCHER_CONVERSION: "Konversi Voucher",
};

export const depositVoucherTypeLabels: Record<string, string> = {
  FOOD: "Voucher Makan",
};

export type CreateDepositAdjustmentPayload = {
  deposit_id: number;
  type: "VOUCHER_CONVERSION";
  amount: number;
  transaction_date: string | null;
  quantity: number;
  details: {
    voucher_type: DepositVoucherType;
    unit_amount: number;
    quantity: number;
  }[];
  notes: string | null;
};

export type DepositAllocation = {
  id: number;
  allocation_reference: string;
  invoice_id: number;
  invoice_number: string | null;
  payment_id: number;
  amount: string;
  deposit_balance_before: string;
  deposit_balance_after: string;
  invoice_outstanding_before: string;
  invoice_outstanding_after: string;
  trigger_source: string;
  status: string;
  created_at: string | null;
};

export type DepositLedger = {
  id: number;
  transaction_type: string;
  reference_type: string | null;
  reference_id: number | null;
  transaction_date: string | null;
  quantity: number | null;
  amount: string;
  balance_before: string;
  balance_after: string;
  approval_status: string;
  actor_id: number | null;
  created_at: string | null;
};

export type DepositSourceRecord = DepositSource & {
  deposit_id: number;
  deposit_number: string;
  sales_order_id: number | null;
};

export type DepositDetail = DepositRecord & {
  sources: DepositSourceRecord[];
  adjustments: DepositAdjustment[];
  allocations: DepositAllocation[];
  ledgers: DepositLedger[];
};

type DepositPaginationMeta = {
  current_page: number;
  last_page: number;
  from: number | null;
  to: number | null;
  total: number;
  per_page?: number;
  links?: { url: string | null; label: string; active: boolean }[];
  path?: string | null;
};

export type DepositListResponse = {
  data: DepositDetail[];
  links?: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta?: DepositPaginationMeta;
};

export type DepositListParams = {
  page: number;
  per_page: number;
  "filter[customer_id]"?: string;
  "filter[partner_id]"?: string;
};

export type DepositAdjustmentListParams = {
  page: number;
  per_page: number;
};

export type DepositAdjustmentListResponse = {
  data: DepositAdjustmentRecord[];
  links?: DepositListResponse["links"];
  meta?: DepositPaginationMeta;
};

export type DepositSourceListResponse = {
  data: DepositSourceRecord[];
  meta?: DepositPaginationMeta;
};

export type DepositSourceFilters = {
  "filter[deposit_id]"?: string;
  "filter[sales_order_id]"?: string;
  "filter[source_type]"?: string;
  "filter[status]"?: string;
};

export type DepositSourceListParams = DepositSourceFilters & {
  page: number;
  per_page: number;
};

export const MAX_DEPOSIT_BARCODES = 500;

export type DepositTicketSelection = {
  source_type: "ticket";
  sales_order_id: number;
  barcodes: string[];
};

export type DepositTicketPreview = {
  eligible: boolean;
  valid_count: number;
  invalid_count: number;
  total_amount: number;
  tickets: string[];
  confirmation_token?: string;
};
