type EventOrderUser = {
  id: number;
  employee_id: string;
  name: string;
  email: string;
  whatsapp_number: string | null;
  position: string;
};

export type EventOrderRecord = {
  id: number;
  sales_order_id: number;
  department_id: string;
  department_name: string;
  sub_department_id: string | null;
  sub_department_name: string | null;
  description: string;
  is_refund: boolean;
  refund_amount: number;
  refund_bank_name: string | null;
  refund_bank_branch: string | null;
  refund_account_number: string | null;
  refund_account_name: string | null;
  refund_account_phone: string | null;
  refund: Record<string, unknown> | null;
  serving_locations: {
    id: number;
    location_id: number;
    location: {
      id: number;
      name: string;
    };
    location_detail: string;
    quantity: number;
    serving_type_id: number;
    serving_type: {
      id: number;
      name: string;
    };
  }[];
  product_id: number;
  product_code: string | null;
  product_description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  shopping_voucher: Record<string, unknown>[] | null;
  voucher_tour_leader: number | null;
  meal_voucher: { name: string; quantity: number }[] | null;
  ticket_print_date: string | null;
  serving_time: string | null;
  start_at: string | null;
  end_at: string | null;
  status: string;
  status_label: string;
  received_by: number | null;
  received_at: string | null;
  created_by: number;
  attachments: (string | { url: string; name?: string; mime_type?: string })[];
  sales_order: {
    id: number;
    invoice_id: number;
    invoice_number: string;
    sales_order_number: string;
    sales_person_name: string;
    partner_name: string | null;
    partner_branch_name: string | null;
    segment_name: string;
    customer_name: string;
    sales_order_date: string;
    arrival_date: string;
    arrival_type: string;
    arrival_time: string;
    status: string;
    status_label: string;
  };
  product: {
    id: number;
    name: string;
    description: string | null;
    category_id: number;
    product_category_id: number;
    category: {
      id: number;
      name: string;
      is_active: boolean;
      is_ticket: boolean;
      is_food_beverage: boolean;
      is_retail: boolean;
      is_merchandise: boolean;
    } | null;
    reference_file: string | null;
    segment?: string | null;
    department_owner?: string[];
    day_type: string | null;
    price: number | string;
    has_bonus: boolean;
    bonus_buy_qty: number | null;
    bonus_get_qty: number | null;
    status: string;
    status_label: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  };
  created_by_user: EventOrderUser | null;
  received_by_user: EventOrderUser | null;
  created_at: string;
  updated_at: string;
};

export type EventOrderFilters = {
  "filter[search]"?: string;
  "filter[status]"?: string;
  "filter[sales_order_id]"?: number;
  "filter[product_category_id]"?: number;
  "filter[date_from]"?: string;
  "filter[date_to]"?: string;
};

export type EventOrderListParams = EventOrderFilters & {
  page: number;
  per_page: number;
};

export type EventOrderFnbSummary = {
  product_id: number;
  menu_name: string;
  total_quantity: number;
  details: {
    event_order_id: number;
    group_name: string | null;
    quantity: number;
    start_at: string | null;
    end_at: string | null;
    serving_locations: {
      location_id: number | null;
      location_name: string | null;
      location_detail: string | null;
      quantity: number;
      serving_type: string | null;
    }[];
  }[];
};

export type EventOrderResponse = {
  data: EventOrderRecord[];
  fnb_summary?: EventOrderFnbSummary[] | null;
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    path: string;
    per_page: number;
    to: number | null;
    total: number;
  };
};
