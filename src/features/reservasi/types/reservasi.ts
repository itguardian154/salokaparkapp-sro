import type { TicketAdditionTransaction } from "../tiket/types/ticket-additions";

export type ReservasiStatus = string;

export type ArrivalDaySettlementPayload = {
    payment_date: string;
    payment_type: "bukti_bayar" | "surat_keterangan";
    amount: number;
    payment_method_id: number;
    deposit_number: string | null;
    account_holder_name: string | null;
    from_bank: string | null;
    notes: string | null;
};

export type ReservasiSettlementPaymentMethod = {
    id: number;
    name: string;
    type?: string | null;
    account_number?: string | null;
    is_active?: boolean;
};

// ==============================
// RESERVASI LIST
// ==============================

export type ReservasiRecord = {
    id: number;
    invoice_id: number;
    invoice_number: string;
    sales_order_number: string;
    booking_type: string;

    customer_id: number;
    customer_name: string | null;
    customer_address: string | null;
    customer_city: string | null;
    customer_province: string | null;
    customer_phone: string | null;
    customer_contact_person: string | null;

    sales_person_id: string | number;
    sales_person_name: string | null;

    partner_id: number | null;
    partner_name: string | null;
    partner_association_name: string | null;
    partner_city: string | null;
    partner_province: string | null;
    partner_phone: string | null;
    partner_contact_person: string | null;

    partner_branch_id: number | null;
    partner_branch_name: string | null;
    partner_branch_city: string | null;
    partner_branch_province: string | null;
    partner_branch_phone: string | null;
    partner_branch_contact_person: string | null;

    segment_id: number;
    segment_name: string | null;
    segment_detail_id: number | null;
    segment_detail_name: string | null;
    sub_segment_detail_id: number | null;
    sub_segment_detail_name: string | null;
    segment_option_id: number | null;
    segment_option_name: string | null;

    sales_order_date: string | null;
    arrival_date: string | null;
    access_tour_leader: number | null;
    arrival_type: string | null;
    arrival_time: string | null;

    subtotal: number;
    discount_amount: number;
    total_amount: number;
    paid_amount: number;

    payment_status: string;

    ticket_created_count: number;
    total_ticket_count: number;
    ticket_printed_count: number;
    ticket_used_count: number;

    status: ReservasiStatus;
    status_label: string;
    notes: string | null;

    created_by: number;
    created_by_name: string | null;
};

// ==============================
// RESERVASI DETAIL
// ==============================

export type ReservasiDetail = ReservasiRecord & {
    invoice_date?: string | null;
    uncreated_ticket_count: number | null;
    ticket_addition_total?: number | string | null;
    ticket_additions?: TicketAdditionTransaction[] | null;
    items: ReservasiItem[];
    event_orders: ReservasiDetailEO[];
    activities: ReservasiActivity[];
    approvals: ReservasiApproval[];

    sales_person: ReservasiSalesPerson;

    created_at: string;
    updated_at: string;
};

// ==============================
// CREATE RESERVASI
// ==============================

export type CreateReservasi = {
    invoice_id: number;
    event_orders: CreateReservasiEventOrder[];
    access_tour_leader: number;
    arrival_type: string;
    arrival_time: string;
};

// ==============================
// GENERATE EVENT ORDER
// ==============================

export type GenerateReservasiEventOrderResponse = {
    invoice_id: number;
    invoice_number: string;
    event_orders: GenerateReservasiEventOrder[];
};

export type EventOrderRefund = {
    is_refund?: boolean | 0 | 1 | "0" | "1" | null;
    refund_amount?: number;
    refund_description?: string | null;
    refund_bank_name?: string | null;
    refund_bank_branch?: string | null;
    refund_account_number?: string | null;
    refund_account_name?: string | null;
    refund_account_phone?: string | null;
};

export type GenerateReservasiEventOrder = EventOrderRefund & {
    department_id: string;
    department_name: string;
    description: string;

    meal_voucher?: MealVoucherValue;
    voucher_tour_leader?: number | null;
    shopping_voucher?: number | null;

    product_id?: number | null;
    product_code?: string | null;
    product_description?: string | null;
    quantity?: string | number | null;
    unit_price?: string | number | null;
    total_price?: string | number | null;
    serving_locations?: EventOrderServingAllocation[];
    serving_time?: string | null;
    location_id?: number | null;
    location_detail?: string | null;
    serving_type_id?: number | null;

    attachments?: string[] | null;

    status: string;
    status_label: string;
};

// ==============================
// SHOPPING VOUCHER
// ==============================

export type ShoppingVoucher = {
    name: string;
    quantity: string;
    pecahan: string;
};

export type MealVoucher = {
    name: string;
    quantity?: number | string | null;
};

export type MealVoucherValue = MealVoucher[] | number | null;

// ==============================
// CREATE EVENT ORDER
// ==============================

export type EventOrderPackageRequest = {
    id: number | string;
    name: string;
    time: string;
    servingType: string;
    locationId: number | null;
    locationName: string;
    description: string;
};

export type CreateReservasiEventOrder = Omit<EventOrderRefund, "is_refund"> & {
    is_refund?: 0 | 1;
    department_id: string;
    department_name: string;
    sub_department_id: string | null;
    sub_department_name: string | null;

    description: string | null;

    location_id: number | null;
    location_detail: string | null;

    product_id: number | null;
    product_code: string | null;
    product_description: string | null;

    quantity: number | string | null;
    unit_price: number | string | null;
    total_price: number | string | null;

    shopping_voucher: ShoppingVoucher[];
    voucher_tour_leader: number | null;
    meal_voucher: MealVoucherValue;

    ticket_print_date: string | null;
    serving_time: string | null;
    serving_location: string | null;
    serving_type: string | null;
    serving_locations?: EventOrderServingAllocation[] | null;

    start_at: string | null;
    end_at: string | null;

    attachments?: (string | File)[] | null;

    status: string;
    status_label: string;
};

// ==============================
// EDIT EVENT ORDER
// ==============================

export type EditReservasiEventOrder = EventOrderRefund & {
    department_id: string;
    department_name: string;
    sub_department_id: string | null;
    sub_department_name: string | null;

    description: string | null;

    location_id: number | null;
    location_detail: string | null;

    product_id: number | null;
    product_code: string | null;
    product_description: string | null;

    quantity: number | string | null;
    unit_price: number | string | null;
    total_price: number | string | null;

    shopping_voucher: ShoppingVoucher[];
    voucher_tour_leader: number | null;
    meal_voucher: MealVoucherValue;

    ticket_print_date: string | null;
    serving_time: string | null;
    serving_location: string | null;
    serving_type: string | null;

    start_at: string | null;
    end_at: string | null;

    status: string;
    status_label: string;
};

// ==============================
// RESERVASI ITEM
// ==============================

export type ReservasiItem = {
    category_id?: number | null;
    id: number;
    invoice_item_id: number;
    product_id: number;
    product_code: string | null;
    product_name: string;
    product_description: string | null;
    product_type?: string | null;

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
    is_ticket?: boolean | null;
};

// ==============================
// EVENT ORDER ATTACHMENT (DETAIL API)
// ==============================

export type EventOrderAttachment = {
    id: number;
    name: string;
    mime_type: string;
    size: number;
    url: string;
};

// ==============================
// RESERVASI DETAIL EVENT ORDER
// ==============================

export type EventOrderLocation = {
    id: number;
    name: string;
};

export type FoodServingType = {
    id: number;
    name: string;
};

export type EventOrderServingAllocation = {
    location_id: number | null;
    location_detail: string | null;
    quantity: number | string;
    serving_type_id: number | null;
    location?: EventOrderLocation | null;
    serving_type?: { name: string } | null;
};

export type EventOrderServingUpdate = {
    orderIndex: number;
} & Partial<Pick<CreateReservasiEventOrder, "serving_locations" | "serving_time">>;

export type UpdateEventOrderServingLocationPayload =
    | Pick<ReservasiDetailEO, "location_id" | "location_detail">
    | {
        serving_locations: {
            location_id: number;
            location_detail: string | null;
            quantity: number;
            serving_type_id: number;
        }[];
    };

export type ReservasiDetailEO = EventOrderRefund & {
    id: number;
    sales_order_id: number;

    department_id: string;
    department_name: string;

    sub_department_id: number | string | null;
    sub_department_name: string | null;

    description: string | null;

    location_id: number | null;
    location_detail: string | null;
    location?: EventOrderLocation | null;
    serving_locations?: EventOrderServingAllocation[];

    product_id: number | null;
    product_code: string | null;
    product_description: string | null;

    quantity: number | null;
    unit_price: number | null;
    total_price: number | null;

    shopping_voucher: ShoppingVoucher[];

    voucher_tour_leader: number | null;
    meal_voucher: MealVoucherValue;

    ticket_print_date: string | null;
    serving_time: string | null;
    serving_location: string | null;
    serving_type: string | null;

    start_at: string | null;
    end_at: string | null;

    // Attachment dari response GET Detail Reservasi
    attachments?: EventOrderAttachment[];

    status: string;
    status_label: string;

    received_by: number | null;
    received_at: string | null;

    created_by: number;
    created_at: string;
    updated_at: string;
};

// ==============================
// RESERVASI ACTIVITY
// ==============================

export type ReservasiActivity = {
    id: number;
    description: string;
    log_name: string;
    event: string;
    action_label: string;

    properties?: unknown[];

    subject: {
        id: number;
        type: string;
    };

    user: {
        id: number;
        name: string;
        email: string;
    } | null;

    changes: {
        before: Record<string, unknown>;
        after: Record<string, unknown>;
        items: ReservasiActivityChange[];
    };

    created_at: string;
    created_at_human: string;
};

export type ReservasiActivityChange = {
    key: string;
    label: string;
    before: unknown;
    after: unknown;
};

// ==============================
// RESERVASI APPROVAL
// ==============================

export type ReservasiApproval = {
    action: string;
    employee_name?: string | null;
    grade?: string | null;
    position?: string | null;
    department?: string | null;
};

// ==============================
// RESERVASI SALES PERSON
// ==============================

export type ReservasiSalesPerson = {
    id: number;
    employee_id: string;
    name: string;
    email: string;
    whatsapp_number: string | null;
    position: string | null;
};

// ==============================
// RESERVASI LIST PARAMS
// ==============================

export type ReservasiListParams = {
    page: number;
    per_page: number;
    "filter[search]"?: string;
    "filter[status]"?: string;
    "filter[sales_person_id]"?: string;
    "filter[segment_id]"?: string;
    "filter[partner_id]"?: string;
    "filter[customer_id]"?: string;
    "filter[arrival_date_from]"?: string;
    "filter[arrival_date_to]"?: string;
    "filter[has_sales_order]"?: number;
};

// ==============================
// RESERVASI DETAIL RESPONSE
// ==============================

export type ReservasiDetailResponse = {
    data: Omit<ReservasiDetail, "ticket_created_count" | "uncreated_ticket_count"> & {
        created_tickets_count?: number | string | null;
        ticket_created_count?: number | string | null;
        uncreated_ticket_count?: number | string | null;
    };
};

// ==============================
// API SHAPES - RESERVASI
// ==============================

export type ReservasiApiRecord = {
    id: number;
    invoice_id: number;
    invoice_number: string;
    sales_order_number: string;
    booking_type: string;

    customer_id: number;
    customer_name: string | null;
    customer_address: string | null;

    sales_person_id: string | number;
    sales_person_name: string | null;
    sales_person?: { name: string | null } | null;

    partner_id: number | null;
    partner_name: string | null;
    partner_branch_id: number | null;
    partner_branch_name: string | null;

    segment_id: number;
    segment_name: string | null;
    segment_detail_id: number | null;
    segment_detail_name: string | null;
    sub_segment_detail_id: number | null;
    sub_segment_detail_name: string | null;
    segment_option_id: number | null;
    segment_option_name: string | null;

    sales_order_date: string | null;
    arrival_date: string | null;
    access_tour_leader: number | null;
    arrival_type: string | null;
    arrival_time: string | null;

    subtotal: string | number;
    discount_amount: string | number;
    total_amount: string | number;
    paid_amount: string | number;

    payment_status: string;

    ticket_created_count: number;
    total_ticket_count: number;
    ticket_printed_count: number;
    ticket_used_count: number;

    status: string;
    status_label: string;

    notes: string | null;

    created_by: number;
    created_by_name: string | null;
};

// ==============================
// RESERVASI PAGINATION META
// ==============================

export type ReservasiPaginationMeta = {
    current_page: number;
    from: number | null;
    last_page: number;
    per_page: number;
    to: number | null;
    total: number;
};

export type ReservasiListResponse = {
    data: ReservasiApiRecord[];
    meta: ReservasiPaginationMeta;
};

// ==============================
// RESERVASI TABLE
// ==============================

export type ReservasiTableRecord = {
    id: number;
    sales_order_number: string;
    sales: string;
    segment_name: string;
    customer_name: string;
    partner_name: string;
    partner_id: number | string | null;
    customer_id: number | string | null;
    arrival_date: string;
    total_ticket_count: number;
    revenue: number;
    status: string;
    status_value: string;
    payment_status: string;
};

export interface ReservasiPayment {
    id: string;
    paymentDate: string | null;
    paymentMethod: string;
    accountHolderName: string;
    fromBank: string;
    toBank: string;
    amount: number;
    notes: string;
    proof: string;
    status: string;
}
