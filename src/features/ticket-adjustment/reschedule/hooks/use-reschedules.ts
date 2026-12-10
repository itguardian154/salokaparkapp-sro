import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { getReschedules } from "../service/reschedule-service";
import type { RescheduleListResponse, RescheduleQueryParams } from "../types/reschedule";

type RescheduleResult = {
  request: RescheduleQueryParams;
  response?: RescheduleListResponse;
  error?: string;
};

export function useReschedules() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [result, setResult] = useState<RescheduleResult>();
  const searchQuery = search.trim();
  const request = useMemo<RescheduleQueryParams>(
    () => ({
      page,
      per_page: pageSize,
      "filter[search]": searchQuery || undefined,
      "filter[status]": status || undefined,
    }),
    [page, pageSize, searchQuery, status],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadReschedules() {
      try {
        const response = await getReschedules(request, controller.signal);
        if (controller.signal.aborted) return;

        if (response.meta.current_page > response.meta.last_page) {
          setPage(response.meta.last_page);
          return;
        }

        setResult({ request, response });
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

  return {
    response: currentResult?.response,
    error: currentResult?.error,
    loading: !currentResult,
    pageSize,
    search,
    status,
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
  };
}
