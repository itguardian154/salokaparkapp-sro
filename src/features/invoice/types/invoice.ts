export type InvoiceStatus = string;

export type InvoiceRecommendationLetter = {
  name: string;
  mime_type: string;
  size: number;
  url: string;
};

export type InvoiceRecord = {
  id: number;
  invoice_id: string;
  sales: string;
  segment_name: string;
  customer_name: string;
  kedatangan: string;
  ticket: number;
  revenue: number;
  status: InvoiceStatus;
  status_value: string;
  payment_status: string;
  partner_name: string;
  recommendation_letter?: InvoiceRecommendationLetter | null;
};

// API shapes used by the invoice list endpoint.
export type InvoiceApiItem = {
  quantity: string | number;
};

export type InvoiceApiRecord = {
  id: number;
  invoice_number: string;
  customer_name: string | null;
  sales_person_name: string | null;
  segment_name: string | null;
  partner_name: string | null;
  arrival_date: string | null;
  total_amount: string | number;
  status: string;
  status_label: string;
  payment_status: string;
  items?: InvoiceApiItem[];
  recommendation_letter?: InvoiceRecommendationLetter | null;
};

export type InvoicePaginationMeta = {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
};

export type InvoiceListResponse = {
  data: InvoiceApiRecord[];
  meta: InvoicePaginationMeta;
};

export type InvoiceListParams = {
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

export type InvoiceExportParams = {
  date_from: string;
  date_to: string;
  approval_status?: string;
  payment_status?: string;
};

export type InvoiceDetailItem = {
  category_id?: number | null;
  id: number;
  product_id: number | null;
  product_name: string;
  product_description: string | null;
  quantity: string | number;
  bonus_quantity?: string | number | null;
  unit_price: string | number;
  is_ticket?: boolean | null;
  discount_amount: string | number;
  subtotal: string | number;
  booking_type: string | null;
};

export type InvoicePaymentMethod = {
  id: number;
  name: string;
  type: string;
  account_number: string | null;
  is_active: boolean;
};

export type InvoicePayment = {
  id?: number | string;
  payment_id?: number | string;
  payment_date?: string | null;
  payment_type?: string | null;
  payment_method?: string | null;
  account_holder_name?: string | null;
  deposit_number?: string | null;
  from_bank?: string |  null;
  to_bank?: string | null;
  amount?: string | number | null;
  notes?: string | null;
  proof_of_payment: string | null;

  attachments?: PaymentAttachment[];
  pending?: boolean;
};

export type InvoiceDetailPayment = Omit<InvoicePayment, "payment_method"> & {
  payment_method_id?: number | null;
  payment_method?: InvoicePaymentMethod | string | null;
};

export type PaymentAttachment = {
  name: string;
  url: string;
  mimeType?: string;
};

export type InvoicePaymentRow = {
  id: string;
  serverId?: number | string;
  paymentDate: string | Date | null;
  isGuaranteeLetter?: boolean;
  paymentType?: string;
  paymentTypeValue?: string;
  uploadType?: "bukti_bayar" | "surat_keterangan";
  paymentMethod: string;
  paymentMethodId?: number;
  paymentMethodDetails?: InvoicePaymentMethod;
  accountHolderName: string;
  depositNumber: string;
  fromBank: string;
  toBank: string;
  amount: string | number | null;
  notes: string;
  proof: string;
  proofUrl?: string;
  proofFiles?: File[];
  attachments?: PaymentAttachment[];
  pending?: boolean;
  editable?: boolean;
};

export type InvoiceAttachment = {
  id: number;
  name: string;
  mime_type: string;
  size: number;
  url: string;
};

export type InvoiceApprovalRecord = {
  id: number;
  action: string;
  from_status?: string | null;
  to_status?: string | null;
  employee_name: string;
  department?: string | null;
  sub_department?: string | null;
  grade?: string | null;
  position?: string | null;
  created_at: string;
};

export type InvoicePaymentForm = {
  paymentMethodType?: string;
  paymentDate: Date | undefined;
  paymentMethod: string;
  paymentMethodId?: number;
  accountHolderName: string;
  depositNumber: string;
  fromBank: string;
  toBank: string;
  amount: string;
  notes: string;
  proofFiles: File[];
};

export type InvoiceActivity = {
  id: number;
  description: string;
  log_name: string;
  event?: string | null;
  action_label?: string | null;
  subject: {
    id: number;
    type: string;
  } | null;
  user: {
    id: number;
    name: string;
    email: string;
  } | null;
  changes: {
    before: unknown[] | Record<string, unknown>;
    after: Record<string, unknown>;
    items?: {
      key: string;
      label: string;
      before: unknown;
      after: unknown;
    }[];
  };
  created_at: string;
  created_at_human: string;
};

export type InvoiceDetail = {
  id: number;
  invoice_number: string | null;
  customer_id: number | null;
  customer_name: string | null;
  customer_contact_person: string | null;
  customer_address: string | null;
  sales_person_id: string | null;
  sales_person_name: string | null;
  partner_id: number | null;
  partner_name: string | null;
  partner_branch_city?: string | null;
  partner_branch_province?: string | null;
  partner_province?: string | null;
  partner_city?: string | null;
  partner_branch_id?: number | string | null;
  segment_id: number | null;
  segment_name?: string | null;
  segment_detail_id: number | null;
  segment_detail_name?: string | null;
  sub_segment_detail_id: number | null;
  sub_segment_detail_name?: string | null;
  segment_option_id?: number | null;
  segment_option_name?: string | null;
  booking_type?: string | null;
  type_order?: string | null;
  customer_phone?: string | null;
  customer_province?: string | null;
  customer_city?: string | null;
  invoice_date: string | null;
  arrival_date: string | null;
  due_date: string | null;
  status?: string | null;
  status_label?: string | null;
  payment_status?: string | null;
  notes: string | null;
  total_amount: string | number;
  paid_amount?: string | number | null;
  remaining_amount?: string | number | null;
  payments?: InvoicePayment[];
  attachments?: InvoiceAttachment[];
  approvals?: InvoiceApprovalRecord[];
  items?: InvoiceDetailItem[];
  activities: InvoiceActivity[];
  partner_association_name?: string | null;
  partner_phone?: string | null;
  partner_contact_person?: string | null;
  partner_branch_phone?: string | null;
  partner_branch_contact_person?: string | null;
};

export type InvoiceDetailData = Omit<InvoiceDetail, "payments"> & {
  payments?: InvoiceDetailPayment[];
};

export type InvoiceDetailResponse = { data: InvoiceDetailData };


export type ReservasiInvoiceDetail = {
    id: number;
    invoice_number: string;
    invoice_date?: string | null;
    customer_name?: string | null;
    customer_city?: string | null;
    customer_province?: string | null;
    customer_phone?: string | null;
    customer_contact_person?: string | null;
    subtotal?: number | string | null;
    total_amount?: number | string | null;
    paid_amount?: number | string | null;
    payment_status?: string | null;
    payments: InvoicePayment[];
};
