export type AkunBankRecord = {
  id: number;
  account_name: string;
  account_number: string;
  bank_name: string;
  branch_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AkunBankActivity = {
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

export type AkunBankDetail = AkunBankRecord & {
  activities: AkunBankActivity[];
};

export type AkunBankDetailResponse = {
  data: AkunBankDetail;
};

export type AkunBankPaginationLink = {
  url: string | null;
  label: string;
  page: number | null;
  active: boolean;
};

export type AkunBankListResponse = {
  data: AkunBankRecord[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    links: AkunBankPaginationLink[];
    path: string;
    per_page: number;
    to: number | null;
    total: number;
  };
};

export type AkunBankFilter = {
  is_active: string;
};

export type AkunBankFilters = {
  filter: AkunBankFilter;
};

export type AkunBankQueryParams = {
  page: number;
  per_page: number;
  "filter[search]"?: string;
  "filter[is_active]"?: string;
};

export type CreateAkunBankPayload = {
  account_name: string;
  account_number: string;
  bank_name: string;
  branch_name: string;
  is_active: boolean;
};

export type UpdateAkunBankPayload = FormData;
