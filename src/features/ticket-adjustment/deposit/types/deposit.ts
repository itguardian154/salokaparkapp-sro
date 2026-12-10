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

export type DepositListResponse = {
  data: DepositRecord[];
  meta: {
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
  };
};

export type DepositListParams = {
  page: number;
  per_page: number;
  "filter[customer_id]"?: string;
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
