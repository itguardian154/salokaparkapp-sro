export type DashboardSalesParams = {
  start_date: string;
  end_date: string;
};

export type SalesRevenueRanking = {
  rank: number;
  name: string;
  pax: number;
  revenue: number;
};

export type SalesAchievement = SalesRevenueRanking & { spc: number | null };

export type SalesEvent = {
  date: string;
  event_count: number;
  revenue: number;
};

export type SalesApprovalBottleneck = {
  department_id: string;
  department_name: string;
  pending_count: number;
  average_pending_days: number;
};

export type DashboardSalesData = {
  filters: DashboardSalesParams;
  summary: {
    target_vs_realization: {
      target_amount: number | null;
      realization_amount: number;
      achievement_percentage: number | null;
    };
    invoice_outstanding: { amount: number; invoice_count: number };
    sales_orders_pending_approval: number;
    event_orders_pending_by_department: number;
    total_pax: number;
    total_revenue: number;
  };
  approval_bottlenecks: SalesApprovalBottleneck[];
  event: SalesEvent[];
  top_customers: SalesRevenueRanking[];
  top_areas: SalesRevenueRanking[];
  segment_achievement: SalesRevenueRanking[];
  sales_achievement: SalesAchievement[];
};
