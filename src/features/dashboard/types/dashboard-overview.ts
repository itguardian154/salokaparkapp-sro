export type DashboardOverviewParams = {
  start_date: string;
  end_date: string;
  status: string;
};

export type OverviewSummaryData = {
  total_event_orders: number;
  pending_approval: number;
  approved: number;
  group_count: number;
  total_pax: number;
  total_ticket: number;
  compliment: number;
  voucher_tour_leader: number;
  visitor_ids: number;
};

export type OverviewComparison = {
  previous_start_date: string;
  previous_end_date: string;
  total_event_orders_change: number;
  pending_approval_change: number;
  approved_change: number;
};

export type OverviewGroup = {
  sales_order_id: number;
  group_name: string;
  arrival_date: string;
  open_gate: string | null;
  pax: number;
  total_ticket: number;
  visitor_ids: number;
};

export type OverviewEventOrder = Pick<OverviewGroup, "group_name" | "arrival_date" | "open_gate" | "pax"> & {
  event_order_id: number;
  event_order_date: string;
  status: string;
  status_label: string;
  display_status: string;
};

export type OverviewNeed = {
  event_order_id: number;
  sales_order_id: number;
  group_name: string;
  arrival_date: string | null;
  department_name: string;
  product_name: string | null;
  quantity: number;
  serving_locations: { location: string; serving_type: string | null; quantity: number }[];
  status: string;
  status_label: string;
};

export type OverviewStatusOption = { value: string; label: string };

export type DashboardOverviewData = {
  summary: OverviewSummaryData;
  comparison: OverviewComparison;
  groups: { total: number; items: OverviewGroup[] };
  today_needs: OverviewNeed[];
  recent_event_orders: OverviewEventOrder[];
  status_options: OverviewStatusOption[];
};
