
export type PaymentMethodRecord = {
  id: number;
  name: string;
  type: string;
  account_number: string | null;
  is_active: boolean;
};

export type PaymentMethodPayload = Omit<PaymentMethodRecord, "id" | "account_number"> & {
  account_number?: string;
};

export type PaymentMethodQueryParams = {
  page: number;
  per_page: number;
  "filter[search]"?: string;
  "filter[type]"?: string;
  "filter[is_active]"?: string;
};

export type PaymentMethodListResponse = {
  data: PaymentMethodRecord[];
  last_page?: number;
  meta?: {
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
  };
};

export type PaymentMethodDetail = PaymentMethodRecord & {
  activities?: {
    id: string | number;
    description: string;
    event?: string | null;
    action_label?: string | null;
    changes?: unknown;
    created_at: string | null;
    created_at_human: string | null;
    user: { name: string } | null;
  }[];
};
