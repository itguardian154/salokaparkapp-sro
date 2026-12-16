import { useEffect, useState } from "react";
import {
  getPaymentMethodErrorMessage,
  getPaymentMethods,
} from "../service/payment-method";
import type { PaymentMethodListResponse } from "../types/payment-method";

const emptyFilters = { search: "", type: "", status: "" };

export default function usePaymentMethods() {
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [itemPerPage, setItemPerPage] = useState(25);
  const [response, setResponse] = useState<PaymentMethodListResponse>({
    data: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getPaymentMethods(
          {
            page,
            per_page: itemPerPage,
            "filter[search]": filters.search.trim() || undefined,
            "filter[type]": filters.type.trim() || undefined,
            "filter[is_active]":
              filters.status === "true" || filters.status === "1"
                ? "1"
                : filters.status === "false" || filters.status === "0"
                  ? "0"
                  : undefined,
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        if (result.meta && page > result.meta.last_page && page > 1) {
          setPage(Math.max(1, result.meta.last_page));
          return;
        }
        setResponse(result);
      } catch (error: unknown) {
        if (controller.signal.aborted) return;
        setError(
          getPaymentMethodErrorMessage(
            error,
            "Gagal memuat metode pembayaran.",
          ),
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [filters, page, itemPerPage, refreshKey]);

  return {
    data: response.data,
    meta: response.meta,
    loading,
    error,
    filters,
    changeFilters: (changes: Partial<typeof emptyFilters>) => {
      setFilters((current) => ({ ...current, ...changes }));
      setPage(1);
    },
    resetFilters: () => {
      setFilters(emptyFilters);
      setPage(1);
    },
    itemPerPage,
    changeItemPerPage: (size: number) => {
      setItemPerPage(size);
      setPage(1);
    },
    setPage,
    refetch: () => setRefreshKey((key) => key + 1),
  };
}
