import { formatTanggal } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { getRefunds } from "../service/refund-service";
import type { RefundListResponse, RefundQueryParams } from "../types/refund";

type RefundOption = { id: string; name: string };

const initialFilters = {
  search: "",
  sales: null as RefundOption | null,
  group: null as RefundOption | null,
  arrivalFrom: "",
  arrivalTo: "",
  status: "",
};

type RefundListPage = {
  data: RefundListResponse["data"];
  meta: Pick<RefundListResponse["meta"], "current_page" | "last_page" | "from" | "to" | "total">;
};

type RefundListRequest = {
  params: RefundQueryParams;
  allPages: boolean;
  refresh: number;
};

type RefundListResult = {
  request: RefundListRequest;
  response: RefundListPage | null;
  error: string | null;
  statusOptions: string[];
};

function matchesOption(
  selected: RefundOption | null,
  id: string | number | null | undefined,
  name: string | null | undefined,
) {
  if (!selected) return true;
  if (id != null && id !== "") return String(id) === selected.id;
  return name?.trim().toLowerCase() === selected.name.trim().toLowerCase();
}

export function useRefunds() {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<RefundListResult>();
  const { search, sales, group, arrivalFrom, arrivalTo, status } = filters;
  const filterSalesOrders = Boolean(sales || group || arrivalFrom);
  const requestPage = filterSalesOrders ? 1 : page;
  const requestPageSize = filterSalesOrders ? 100 : pageSize;
  const request = useMemo<RefundListRequest>(
    () => ({
      params: {
        page: requestPage,
        per_page: requestPageSize,
        "filter[search]": search.trim() || undefined,
        status: status || undefined,
      },
      allPages: filterSalesOrders,
      refresh,
    }),
    [requestPage, requestPageSize, search, status, filterSalesOrders, refresh],
  );

  useEffect(() => {
    const controller = new AbortController();
    const { params, allPages } = request;

    async function loadRefunds() {
      try {
        const response = await getRefunds(params, controller.signal);
        const data = [...response.data];

        // The refund API paginates before we can filter its sales-order fields.
        if (allPages) {
          for (let nextPage = 2; nextPage <= response.meta.last_page; nextPage += 1) {
            if (controller.signal.aborted) return;
            const next = await getRefunds({ ...params, page: nextPage }, controller.signal);
            data.push(...next.data);
          }
        }

        if (!controller.signal.aborted) {
          const statuses = data.map((refund) => refund.status).filter(Boolean);
          setResult((previous) => ({
            request,
            response: { data, meta: response.meta },
            error: null,
            statusOptions: [...new Set([...(previous?.statusOptions ?? []), ...statuses])].sort(),
          }));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            request,
            response: null,
            error: error instanceof Error ? error.message : "Gagal memuat refund.",
            statusOptions: previous?.statusOptions ?? [],
          }));
        }
      }
    }

    void loadRefunds();
    return () => controller.abort();
  }, [request]);

  const currentResult = result?.request === request ? result : undefined;
  const response = useMemo<RefundListPage | undefined>(() => {
    const loaded = currentResult?.response;
    if (!loaded) return undefined;
    if (!filterSalesOrders) return loaded;

    const matches = loaded.data.filter(({ sales_order: order }) => {
      const salesId = order?.sales_person_id ?? order?.sales_person?.employee_id;
      const salesName = order?.sales_person_name ?? order?.sales_person?.name;
      if (!matchesOption(sales, salesId, salesName)) return false;
      if (!matchesOption(group, order?.customer_id, order?.customer_name)) return false;
      if (!arrivalFrom) return true;

      const date = formatTanggal(order?.arrival_date, "YYYY-MM-DD");
      return date >= arrivalFrom && date <= arrivalTo;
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
  }, [currentResult, filterSalesOrders, sales, group, arrivalFrom, arrivalTo, page, pageSize]);

  function changeFilters(next: Partial<typeof initialFilters>) {
    setPage(1);
    setFilters((current) => ({ ...current, ...next }));
  }

  return {
    response,
    error: currentResult?.error,
    loading: !currentResult,
    pageSize,
    search,
    sales,
    group,
    status,
    hasFilters: filterSalesOrders || Boolean(status),
    statusOptions: result?.statusOptions ?? [],
    setPage,
    setPageSize: (size: number) => {
      setPage(1);
      setPageSize(size);
    },
    setSearch: (search: string) => changeFilters({ search }),
    setSales: (sales: RefundOption | null) => changeFilters({ sales }),
    setGroup: (group: RefundOption | null) => changeFilters({ group }),
    setArrivalDateRange: (arrivalFrom: string, arrivalTo: string) =>
      changeFilters({ arrivalFrom, arrivalTo }),
    setStatus: (status: string) => changeFilters({ status }),
    resetFilters: () => changeFilters({
      sales: null,
      group: null,
      arrivalFrom: "",
      arrivalTo: "",
      status: "",
    }),
    refetch: () => setRefresh((current) => current + 1),
  };
}
