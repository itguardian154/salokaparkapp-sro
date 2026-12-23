import type { MealVoucherValue } from "@/features/reservasi/types/reservasi";

export type ArrivalGroup = {
  id: number;
  customerName: string;
  city: string;
  contactPerson?: string | null;
  salesOrderNumber?: string;
  totalTickets: number;
  enteredTickets: number;
 arrivalStatus: NonNullable<ArrivalControlDetail["arrival_control"]>["status"];
  cateringStatus: string | null;
};

type ArrivalTicketSummary = {
  total: number;
  printed: number;
  not_printed: number;
  checked_in: number;
  not_checked_in: number;
};

type ArrivalCustomer = {
  id: number;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  province_name: string | null;
  city_name: string | null;
};

type ArrivalTicket = {
  id: number;
  sales_order_id: number;
  sales_order_detail_id: number;
  product_id: number;
  product_name: string;
  is_bonus: boolean;
  barcode: string;
  date: string;
  date_plan: string | null;
  is_reschedule: boolean;
  status: string;
  is_printed: boolean;
  printed_at: string | null;
  date_used: string | null;
  created_at: string;
};

type ArrivalEventLocation = {
  id: number;
  name: string;
  quota: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ArrivalEventOrder = {
  id: number;
  sales_order_id: number;
  department_id: string;
  department_name: string;
  sub_department_id: string | null;
  sub_department_name: string | null;
  description: string | null;
  is_refund: boolean;
  refund_amount: number;
  refund_bank_name: string | null;
  refund_bank_branch: string | null;
  refund_account_number: string | null;
  refund_account_name: string | null;
  refund_account_phone: string | null;
  location_id: number | null;
  location: ArrivalEventLocation | null;
  location_detail: string | null;
  product_id: number | null;
  product_code: string | null;
  product_description: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  shopping_voucher: number | null;
  voucher_tour_leader: number | null;
  meal_voucher: MealVoucherValue;
  ticket_print_date: string | null;
  serving_time: string | null;
  serving_type: string | null;
  start_at: string | null;
  end_at: string | null;
  status: string;
  status_label: string;
  received_by: number | null;
  received_at: string | null;
  created_by: number;
  created_at: string;
  updated_at: string;
};

type ArrivalControlDetail = {
  sales_order_id: number;
  sales_order_number: string;
  arrival_date: string;
  arrival_time: string | null;
  arrival_type: string;
  arrival_control: {
    arrived_at: string | null;
    entered_at: string | null;
    departed_at: string | null;
    status: string;
  } | null;
  food_serving_status: {
    ready_at: string | null;
    meal_at: string | null;
    status: string;
    event_orders: ArrivalEventOrder[];
  } | null;
  ticket_summary: ArrivalTicketSummary;
  customer: ArrivalCustomer;
  tickets: ArrivalTicket[];
};

export type ArrivalControlData = {
  arrival_date: string;
  summary: {
    sales_orders_count: number;
    ticket_summary: ArrivalTicketSummary;
  };
  details: ArrivalControlDetail[];
};

export type ArrivalControlResponse = {
  data: ArrivalControlData;
};

export type ArrivalConfirmationAction = "arrived" | "departed";

export type FoodServingPayload =
  | { status: "Siap"; ready_at: string; meal_at?: never }
  | { status: "Sudah Makan"; meal_at: string; ready_at?: never };

export type ArrivalConfirmationResponse = {
  message: string;
  data: ArrivalControlDetail["arrival_control"] & {
    id: number;
    sales_order_id: number;
    created_at: string | null;
    updated_at: string | null;
  };
};
