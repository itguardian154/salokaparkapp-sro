import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { getDeposits } from "../service/deposit-service";
import type { DepositListParams, DepositListResponse } from "../types/deposit";

type DepositCustomer = { id: string; name: string };
type DepositListRequest = { params: DepositListParams; allPages: boolean };
type DepositListResult = {
  request: DepositListRequest;
  response?: DepositListResponse;
  error?: string;
  statusOptions: string[];
};

export function useDeposits() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [customer, setCustomer] = useState<DepositCustomer | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [result, setResult] = useState<DepositListResult>();
  const query = search.trim().toLowerCase();
  const allPages = Boolean(query || status);
  const serverPage = allPages ? 1 : page;
  const serverPageSize = allPages ? 100 : pageSize;
  const customerId = customer?.id;
  const request = useMemo<DepositListRequest>(() => ({
    params: { page: serverPage, per_page: serverPageSize, "filter[customer_id]": customerId },
    allPages,
  }), [serverPage, serverPageSize, customerId, allPages]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDeposits() {
      try {
        const response = await getDeposits(request.params, controller.signal);
        if (controller.signal.aborted) return;

        if (response.meta.current_page > response.meta.last_page) {
          setPage(response.meta.last_page);
          return;
        }

        const records = [...response.data];
        // SRO filters by customer. Search and status need to span the matching pages.
        if (request.allPages) {
          for (let page = 2; page <= response.meta.last_page; page += 1) {
            const next = await getDeposits({ ...request.params, page }, controller.signal);
            if (controller.signal.aborted) return;
            records.push(...next.data);
          }
        }

        const statuses = records.map((record) => record.status).filter(Boolean);
        setResult((previous) => ({
          request,
          response: { data: records, meta: response.meta },
          statusOptions: [...new Set([...(previous?.statusOptions ?? []), ...statuses])].sort(),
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
      return [record.deposit_number, record.customer_name, record.partner_name, record.partner_branch_name]
        .some((value) => value?.toLowerCase().includes(query));
    });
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
  }, [current, allPages, query, status, page, pageSize]);

  return {
    response,
    error: current?.error,
    loading: !current,
    search,
    status,
    customer,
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
    setCustomer: (value: DepositCustomer | null) => {
      setPage(1);
      setCustomer(value);
    },
    resetFilters: () => {
      setPage(1);
      setStatus("");
      setCustomer(null);
    },
  };
}
