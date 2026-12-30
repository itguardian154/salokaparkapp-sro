import { useEffect, useState } from "react";
import { getEventOrders } from "../service/event-order-service";
import type {
  EventOrderFilters,
  EventOrderFnbSummary,
  EventOrderRecord,
  EventOrderResponse,
} from "../types/event-order";

const DEFAULT_ITEM_PER_PAGE = 25;
const EMPTY_ROWS: EventOrderRecord[] = [];
const EMPTY_FNB_SUMMARY: EventOrderFnbSummary[] = [];

export default function useEventOrders() {
  const [response, setResponse] = useState<EventOrderResponse | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [itemPerPage, setItemPerPage] = useState(DEFAULT_ITEM_PER_PAGE);
  const [filters, setFilters] = useState<EventOrderFilters>({});

  useEffect(() => {
    const controller = new AbortController();

    const fetchEventOrders = async () => {
      setLoadingData(true);
      setError(null);

      try {
        const result = await getEventOrders(
          {
            ...filters,
            "filter[search]": filters["filter[search]"]?.trim() || undefined,
            page,
            per_page: itemPerPage,
          },
          controller.signal,
        );
        if (!controller.signal.aborted) setResponse(result);
      } catch (fetchError) {
        if (controller.signal.aborted) return;

        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Gagal mengambil data event order.",
        );
      } finally {
        if (!controller.signal.aborted) setLoadingData(false);
      }
    };

    void fetchEventOrders();
    return () => controller.abort();
  }, [page, itemPerPage, filters]);

  const meta = response?.meta;
  const currentPage = error ? page : (meta?.current_page ?? page);
  const lastPage = meta?.last_page ?? 1;

  const changeItemPerPage = (value: number) => {
    setItemPerPage(value);
    setPage(1);
  };

  return {
    rows: error ? EMPTY_ROWS : (response?.data ?? EMPTY_ROWS),
    fnbSummary: error ? EMPTY_FNB_SUMMARY : (response?.fnb_summary ?? EMPTY_FNB_SUMMARY),
    loadingData,
    error,
    filters,
    updateFilters: (changes: EventOrderFilters) => {
      setFilters((current) => ({ ...current, ...changes }));
      setPage(1);
    },
    resetFilters: () => {
      setFilters({});
      setPage(1);
    },
    itemPerPage,
    setItemPerPage: changeItemPerPage,
    currentPage,
    lastPage,
    fromPage: error ? 0 : (meta?.from ?? 0),
    toPage: error ? 0 : (meta?.to ?? 0),
    totalData: meta?.total ?? 0,
    handlePrevPage: () => {
      if (!loadingData && currentPage > 1) setPage(currentPage - 1);
    },
    handleNextPage: () => {
      if (!loadingData && currentPage < lastPage) setPage(currentPage + 1);
    },
  };
}
