export type DepositRecord = {
  id: number;
  deposit_number: string;
  customer_name: string | null;
  partner_name: string | null;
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

export type DepositDetail = DepositRecord & {
  sources: DepositSource[];
  ledgers: {
    id: number;
    transaction_type: string;
    transaction_date: string | null;
    amount: string;
    balance_before: string;
    balance_after: string;
    approval_status: string;
  }[];
};

export type DepositSourceRecord = DepositSource & {
  deposit_id: number;
  deposit_number: string;
  sales_order_id: number | null;
};

export type DepositSourceListResponse = {
  data: DepositSourceRecord[];
  meta?: {
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
  };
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
