import { useEffect, useState } from "react";
import { getRefunds } from "../service/refund-service";
import type { RefundListResponse, RefundQueryParams } from "../types/refund";

type RefundListResult = {
  params: RefundQueryParams;
  response: RefundListResponse | null;
  error: string | null;
  statusOptions: string[];
};

export function useRefunds() {
  const [params, setParams] = useState<RefundQueryParams>({
    page: 1,
    per_page: 25,
  });
  const [result, setResult] = useState<RefundListResult>();

  useEffect(() => {
    const controller = new AbortController();

    async function loadRefunds() {
      try {
        const response = await getRefunds(params, controller.signal);
        if (!controller.signal.aborted) {
          const statuses = response.data.map((refund) => refund.status).filter(Boolean);
          setResult((previous) => ({
            params,
            response,
            error: null,
            statusOptions: [...new Set([...(previous?.statusOptions ?? []), ...statuses])].sort(),
          }));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            params,
            response: null,
            error: error instanceof Error ? error.message : "Gagal memuat refund.",
            statusOptions: previous?.statusOptions ?? [],
          }));
        }
      }
    }

    void loadRefunds();
    return () => controller.abort();
  }, [params]);

  const currentResult = result?.params === params ? result : undefined;

  return {
    response: currentResult?.response,
    error: currentResult?.error,
    loading: !currentResult,
    pageSize: params.per_page,
    search: params["filter[search]"] ?? "",
    status: params.status ?? "",
    statusOptions: result?.statusOptions ?? [],
    setPage: (page: number) => setParams((current) => ({ ...current, page })),
    setPageSize: (per_page: number) =>
      setParams((current) => ({ ...current, page: 1, per_page })),
    setSearch: (search: string) =>
      setParams((current) => ({
        ...current,
        page: 1,
        "filter[search]": search || undefined,
      })),
    setStatus: (status: string) =>
      setParams((current) => ({ ...current, page: 1, status: status.trim() || undefined })),
    refetch: () => setParams((current) => ({ ...current })),
  };
}
