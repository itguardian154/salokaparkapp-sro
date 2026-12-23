import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { getDeposits, getDepositSources } from "../service/deposit-service";
import type {
  DepositListParams,
  DepositListResponse,
  DepositSourceListParams,
  DepositSourceListResponse,
} from "../types/deposit";

type DepositSourceListRequest = { params: DepositSourceListParams; allPages: boolean };
type FilterOption = { value: string; label: string };
type DepositSourceListResult = {
  request: DepositSourceListRequest;
  response?: DepositSourceListResponse;
  error?: string;
  statusOptions: FilterOption[];
};

function mergeOptions(previous: FilterOption[], current: FilterOption[]) {
  const options = new Map(previous.map((option) => [option.value, option]));
  for (const option of current) {
    if (option.value) options.set(option.value, option);
  }
  return [...options.values()].sort((a, b) => a.label.localeCompare(b.label));
}


export function useDepositSources({
  enabled = true,
  initialStatus = "",
  unpaginated = false,
} = {}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [result, setResult] = useState<DepositSourceListResult>();
  const query = search.trim().toLowerCase();
  const allPages = unpaginated || Boolean(query);
  const serverPage = allPages ? 1 : page;
  const serverPageSize = allPages ? 100 : pageSize;
  const request = useMemo<DepositSourceListRequest>(() => ({
    params: { page: serverPage, per_page: serverPageSize, "filter[status]": status || undefined },
    allPages,
  }), [serverPage, serverPageSize, status, allPages]);

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    async function loadDepositSources() {
      try {
        const response = await getDepositSources(request.params, controller.signal);
        if (controller.signal.aborted) return;

        const lastPage = Math.max(1, response.meta?.last_page ?? 1);
        if (response.meta && request.params.page > lastPage) {
          setPage(lastPage);
          return;
        }

        const records = [...response.data];
        // The API filters by IDs, so number searches need all matching pages.
        if (request.allPages) {
          for (let page = 2; page <= lastPage; page += 1) {
            const next = await getDepositSources({ ...request.params, page }, controller.signal);
            if (controller.signal.aborted) return;
            records.push(...next.data);
          }
        }

        const statuses = records.map(({ status, status_label }) => ({
          value: status,
          label: status_label || status.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase()),
        }));
        setResult((previous) => ({
          request,
          response: { data: records, meta: response.meta },
          statusOptions: mergeOptions(previous?.statusOptions ?? [], statuses),
        }));
      } catch (error) {
        if (controller.signal.aborted) return;
        const message = axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message
          : error instanceof Error ? error.message : undefined;

        setResult((previous) => ({
          request,
          error: message || "Gagal memuat daftar sumber deposit.",
          statusOptions: previous?.statusOptions ?? [],
        }));
      }
    }

    void loadDepositSources();
    return () => controller.abort();
  }, [enabled, request]);

  const current = result?.request === request ? result : undefined;
  const response = useMemo<DepositSourceListResponse | undefined>(() => {
    const loaded = current?.response;
    if (!loaded || !allPages) return loaded;

    const matches = loaded.data.filter((record) => [
      record.deposit_number,
      record.sales_order_number,
      record.deposit_id,
      record.sales_order_id,
    ].some((value) => value != null && String(value).toLowerCase().includes(query)));
    if (unpaginated) return { data: matches };
    if (!loaded.meta) return { data: matches };

    const total = matches.length;
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, lastPage);
    const offset = (currentPage - 1) * pageSize;

    return {
      data: matches.slice(offset, offset + pageSize),
      meta: {
        current_page: currentPage,
        last_page: lastPage,
        from: total ? offset + 1 : null,
        to: total ? Math.min(offset + pageSize, total) : null,
        total,
      },
    };
  }, [current, allPages, query, page, pageSize, unpaginated]);

  return {
    response,
    error: current?.error,
    loading: enabled && !current,
    search,
    status,
    pageSize,
    statusOptions: result?.statusOptions ?? [],
    setPage,
    setPageSize: (size: number) => {
      setPage(1);
      setPageSize(size);
    },
    setSearch: (value: string) => {
      setPage(1);
      setSearch(value);
    },
    setStatus: (value: string) => {
      setPage(1);
      setStatus(value);
    },
    resetFilters: () => {
      setPage(1);
      setSearch("");
      setStatus(initialStatus);
    },
  };
}

type DepositListRequest = { params: DepositListParams; allPages: boolean; enabled: boolean };
type DepositListResult = {
  request: DepositListRequest;
  response?: DepositListResponse;
  error?: string;
  statusOptions: FilterOption[];
};

export function useDeposits({
  enabled = true,
  initialStatus = "",
  unpaginated = false,
} = {}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [customerId, setCustomerId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [result, setResult] = useState<DepositListResult>();
  const query = search.trim().toLowerCase();
  // The deposits endpoint filters by customer and partner ID.
  const allPages = unpaginated || Boolean(query || status);
  const serverPage = allPages ? 1 : page;
  const serverPageSize = allPages ? 100 : pageSize;
  const request = useMemo<DepositListRequest>(() => ({
    params: {
      page: serverPage,
      per_page: serverPageSize,
      "filter[customer_id]": customerId || undefined,
      "filter[partner_id]": partnerId || undefined,
    },
    allPages,
    enabled,
  }), [serverPage, serverPageSize, customerId, partnerId, allPages, enabled]);

  useEffect(() => {
    if (!request.enabled) return;

    const controller = new AbortController();

    async function loadDeposits() {
      try {
        const response = await getDeposits(request.params, controller.signal);
        if (controller.signal.aborted) return;

        const lastPage = Math.max(1, response.meta?.last_page ?? 1);
        if (response.meta && request.params.page > lastPage) {
          setPage(lastPage);
          return;
        }

        const records = [...response.data];
        if (request.allPages) {
          for (let nextPage = 2; nextPage <= lastPage; nextPage += 1) {
            const next = await getDeposits({ ...request.params, page: nextPage }, controller.signal);
            if (controller.signal.aborted) return;
            records.push(...next.data);
          }
        }

        const statusOptions = records.filter((record) => Boolean(record.status)).map(({ status }) => ({
          value: status,
          label: status.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase()),
        }));
        setResult((previous) => ({
          request,
          response: { ...response, data: records },
          statusOptions: mergeOptions(previous?.statusOptions ?? [], statusOptions),
        }));
      } catch (error) {
        if (controller.signal.aborted) return;
        const message = axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message
          : error instanceof Error ? error.message : undefined;
        setResult((previous) => ({
          request,
          error: message || "Gagal memuat daftar deposit.",
          statusOptions: previous?.statusOptions ?? [],
        }));
      }
    }

    void loadDeposits();
    return () => controller.abort();
  }, [request]);

  const current = result?.request === request ? result : undefined;
  const response = useMemo<DepositListResponse | undefined>(() => {
    const loaded = current?.response;
    if (!loaded || !allPages) return loaded;

    const matches = loaded.data.filter((record) => {
      if (status && record.status !== status) return false;
      if (!query) return true;

      return [
        record.deposit_number,
        record.customer_name,
        record.partner_name,
        record.partner_branch_name,
        record.id,
        record.customer_id,
        record.partner_id,
        ...(record.sources ?? []).flatMap((source) => [source.sales_order_number, source.sales_order_id]),
      ].some((value) => value != null && String(value).toLowerCase().includes(query));
    });

    if (unpaginated) return { data: matches };

    const total = matches.length;
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, lastPage);
    const offset = (currentPage - 1) * pageSize;
    return {
      data: matches.slice(offset, offset + pageSize),
      meta: {
        current_page: currentPage,
        last_page: lastPage,
        from: total ? offset + 1 : null,
        to: total ? Math.min(offset + pageSize, total) : null,
        total,
      },
    };
  }, [current, allPages, query, status, page, pageSize, unpaginated]);

  return {
    response,
    error: current?.error,
    loading: enabled && !current,
    search,
    status,
    customerId,
    partnerId,
    pageSize,
    statusOptions: result?.statusOptions ?? [],
    setPage,
    setPageSize: (size: number) => {
      setPage(1);
      setPageSize(size);
    },
    setSearch: (value: string) => {
      setPage(1);
      setSearch(value);
    },
    setStatus: (value: string) => {
      setPage(1);
      setStatus(value);
    },
    setCustomerId: (value: string) => {
      setPage(1);
      setCustomerId(value);
    },
    setPartnerId: (value: string) => {
      setPage(1);
      setPartnerId(value);
    },
    resetFilters: () => {
      setPage(1);
      setSearch("");
      setStatus(initialStatus);
      setCustomerId("");
      setPartnerId("");
    },
  };
}
