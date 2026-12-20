import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { getDepositSources } from "../service/deposit-service";
import type {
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
