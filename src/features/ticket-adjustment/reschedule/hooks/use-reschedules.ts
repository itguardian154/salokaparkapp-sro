import axios from "axios";
import { formatTanggal } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { getReschedules } from "../service/reschedule-service";
import type {
  RescheduleListResponse,
  RescheduleQueryParams,
  RescheduleRecord,
} from "../types/reschedule";
import { useRescheduleArrivalDates } from "./use-reschedule-arrival-dates";

type GroupOption = { id: string; name: string };
type DateBounds = { from: string; to: string };
type RescheduleListRequest = {
  params: RescheduleQueryParams;
  allPages: boolean;
};

type RescheduleResult = {
  request: RescheduleListRequest;
  response?: RescheduleListResponse;
  error?: string;
};

function getDateBounds(range?: DateRange): DateBounds | null {
  if (!range?.from || !range.to) return null;
  return {
    from: formatTanggal(range.from, "YYYY-MM-DD"),
    to: formatTanggal(range.to, "YYYY-MM-DD"),
  };
}

function matchesDateRange(date: string | null | undefined, range: DateBounds | null) {
  if (!range) return true;
  const value = formatTanggal(date, "YYYY-MM-DD");
  return value >= range.from && value <= range.to;
}

function matchesGroup(record: RescheduleRecord, group: GroupOption | null) {
  if (!group) return true;
  const order = record.sales_order;
  if (order?.customer_id != null && order.customer_id !== "") {
    return String(order.customer_id) === group.id;
  }
  return order?.customer_name?.trim().toLowerCase() === group.name.trim().toLowerCase();
}

function paginateRecords(
  records: RescheduleRecord[],
  page: number,
  pageSize: number,
): RescheduleListResponse {
  const total = records.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, lastPage);
  const offset = (currentPage - 1) * pageSize;

  return {
    data: records.slice(offset, offset + pageSize),
    meta: {
      current_page: currentPage,
      last_page: lastPage,
      from: total ? offset + 1 : null,
      to: total ? Math.min(offset + pageSize, total) : null,
      total,
    },
  };
}

export function useReschedules() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [group, setGroup] = useState<GroupOption | null>(null);
  const [arrivalDateRange, setArrivalDateRange] = useState<DateRange>();
  const [rescheduleDateRange, setRescheduleDateRange] = useState<DateRange>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [result, setResult] = useState<RescheduleResult>();
  const searchQuery = search.trim();
  const arrivalBounds = useMemo(() => getDateBounds(arrivalDateRange), [arrivalDateRange]);
  const rescheduleBounds = useMemo(() => getDateBounds(rescheduleDateRange), [rescheduleDateRange]);
  const allPages = Boolean(group || arrivalBounds || rescheduleBounds);
  const serverPage = allPages ? 1 : page;
  const serverPageSize = allPages ? 100 : pageSize;
  const request = useMemo<RescheduleListRequest>(
    () => ({
      params: {
        page: serverPage,
        per_page: serverPageSize,
        "filter[search]": searchQuery || undefined,
        "filter[status]": status || undefined,
      },
      allPages,
    }),
    [serverPage, serverPageSize, searchQuery, status, allPages],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadReschedules() {
      try {
        const response = await getReschedules(request.params, controller.signal);
        if (controller.signal.aborted) return;

        const lastPage = Math.max(1, response.meta.last_page);
        if (!request.allPages && response.meta.current_page > lastPage) {
          setPage(lastPage);
          return;
        }

        const records = [...response.data];
        // Group and date filters need to be applied before pagination.
        if (request.allPages) {
          for (let nextPage = 2; nextPage <= lastPage; nextPage += 1) {
            const next = await getReschedules({ ...request.params, page: nextPage }, controller.signal);
            if (controller.signal.aborted) return;
            records.push(...next.data);
          }
        }

        setResult({ request, response: { ...response, data: records } });
      } catch (error) {
        if (controller.signal.aborted) return;

        const message = axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message
          : error instanceof Error ? error.message : undefined;
        setResult({ request, error: message || "Gagal memuat daftar reschedule." });
      }
    }

    void loadReschedules();
    return () => controller.abort();
  }, [request]);

  const currentResult = result?.request === request ? result : undefined;
  const loaded = currentResult?.response;
  const candidates = useMemo(() => {
    if (!loaded || (!group && !rescheduleBounds)) return loaded?.data;
    return loaded.data.filter((record) =>
      matchesGroup(record, group) && matchesDateRange(record.requested_date, rescheduleBounds),
    );
  }, [loaded, group, rescheduleBounds]);

  const baseResponse = useMemo(() => {
    if (!loaded || !candidates || !allPages) return loaded;
    return paginateRecords(candidates, page, pageSize);
  }, [loaded, candidates, allPages, page, pageSize]);

  const { arrivalDates, loading: arrivalLoading, error: arrivalError } =
    useRescheduleArrivalDates(arrivalBounds ? candidates : baseResponse?.data);

  const response = useMemo(() => {
    if (!arrivalBounds) return baseResponse;
    if (!candidates || arrivalLoading || arrivalError) return undefined;

    const matches = candidates.filter((record) =>
      matchesDateRange(
        record.sales_order?.arrival_date || arrivalDates[record.sales_order_id],
        arrivalBounds,
      ),
    );
    return paginateRecords(matches, page, pageSize);
  }, [arrivalBounds, baseResponse, candidates, arrivalLoading, arrivalError, arrivalDates, page, pageSize]);

  return {
    response,
    arrivalDates,
    error: currentResult?.error ?? (arrivalBounds ? arrivalError : undefined),
    loading: !currentResult || Boolean(arrivalBounds && arrivalLoading),
    pageSize,
    search,
    status,
    group,
    arrivalDateRange,
    rescheduleDateRange,
    hasFilters: allPages || Boolean(status),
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
    setGroup: (value: GroupOption | null) => {
      setPage(1);
      setGroup(value);
    },
    setArrivalDateRange: (value: DateRange | undefined) => {
      setPage(1);
      setArrivalDateRange(value);
    },
    setRescheduleDateRange: (value: DateRange | undefined) => {
      setPage(1);
      setRescheduleDateRange(value);
    },
    resetFilters: () => {
      setPage(1);
      setStatus("");
      setGroup(null);
      setArrivalDateRange(undefined);
      setRescheduleDateRange(undefined);
    },
  };
}
