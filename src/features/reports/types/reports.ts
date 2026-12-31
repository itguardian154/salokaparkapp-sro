type Amount = number | string;

export type ReportItem = {
  id: number | null;
  invoice_item_id: number | null;
  product_id: number | null;
  category_id: number | null;
  product_name: string | null;
  quantity: Amount;
  bonus_quantity: Amount;
  unit_price: Amount;
  total_amount: Amount;
  item_type: string;
};

export type ReportPayment = {
  id: number;
  payment_date: string | null;
  amount: Amount | null;
  from_bank: string | null;
  payment_method: {
    id: number;
    name: string;
    type: string;
    account_number: string | null;
  } | null;
  notes: string | null;
  account_holder_name: string | null;
};

export type ReportInvoice = {
  id: number;
  invoice_number: string;
  invoice_date: string | null;
  customer_name: string | null;
  customer_province: string | null;
  customer_city: string | null;
  customer_contact_person: string | null;
  customer_phone: string | null;
  partner_name: string | null;
  partner_province: string | null;
  partner_city: string | null;
  total_amount: Amount;
  paid_amount: Amount;
  remaining_amount: Amount;
  payments: ReportPayment[];
};

export type ReportsRecord = {
  id: number;
  invoice_id: number | null;
  invoice_number: string | null;
  sales_order_number: string;
  customer_id: number | null;
  customer_name: string | null;
  sales_person_id: string | null;
  sales_person_name: string | null;
  partner_id: number | null;
  partner_name: string | null;
  segment_id: number | null;
  segment_name: string | null;
  sales_order_date: string | null;
  arrival_date: string | null;
  total_amount: Amount;
  paid_amount: Amount;
  payment_status: string;
  status: string;
  items: ReportItem[];
  invoice: ReportInvoice | null;
};

export type ReportPeriod = { date_from: string; date_to: string };

export type ReportQueryParams = ReportPeriod & Partial<ReportFilters> & {
  approval_status?: string;
  payment_status?: string;
  page: number;
  per_page: number;
};

export type ReportResponse = {
  data: {
    period: ReportPeriod;
    rows: ReportsRecord[];
    pagination: {
      current_page: number;
      per_page: number;
      total: number;
      last_page: number;
      from: number | null;
      to: number | null;
    };
    totals: { sales: number; paid: number; remaining: number };
    summaries: {
      payments: { bank: string; account: string; type: string; amount: number }[];
      tickets: { name: string; quantity: number; amount: number }[];
      non_tickets: { product: string; category: string; quantity: number; amount: number }[];
      sales: {
        name: string;
        groups: number;
        ticket_quantity: number;
        ticket_bonus: number;
        ticket_amount: number;
        non_ticket_quantity: number;
        non_ticket_amount: number;
        total: number;
      }[];
    };
  };
};

export type ReportFilters = {
  search: string;
  segment_id: string;
  partner_id: string;
  sales_person_id: string;
  customer_id: string;
  invoice_date_from: string;
  invoice_date_to: string;
};
