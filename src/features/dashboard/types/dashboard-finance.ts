export type DashboardFinanceParams = {
  start_date: string;
  end_date: string;
};

type FinanceTransactionTotal = {
  amount: number;
  transaction_count: number;
};

export type FinancePaymentBreakdown = {
  total: FinanceTransactionTotal;
  items: (FinanceTransactionTotal & { name: string })[];
};

export type FinanceOutstandingBreakdown = {
  total_sales: number;
  total_paid: number;
  total_outstanding: number;
  items: {
    group_name: string;
    sales_amount: number;
    paid_amount: number;
    outstanding_amount: number;
  }[];
};

export type FinanceSegment = {
  segment_name: string;
  sales_amount: number;
  share_percentage: number;
};

export type DashboardFinanceData = {
  filters: DashboardFinanceParams;
  summary: {
    total_sales: FinanceTransactionTotal;
    total_payments: FinanceTransactionTotal;
    outstanding: { amount: number; group_count: number };
  };
  payments_by_bank: FinancePaymentBreakdown;
  payments_by_type: FinancePaymentBreakdown;
  payments_by_pic: FinancePaymentBreakdown;
  outstanding_by_group: FinanceOutstandingBreakdown;
  sales_by_segment: FinanceSegment[];
};
