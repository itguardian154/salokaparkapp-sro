import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

type DetailRequest = { id: string; attempt: number };

type DetailResult<T> = { request: DetailRequest } & (
  | { detail: T }
  | { error: string; notFound: boolean }
);

export function useTicketAdjustmentDetail<T>(
  getDetail: (id: string, signal: AbortSignal) => Promise<T>,
  notFoundMessage: string,
  loadErrorMessage: string,
  { keepDetailWhileLoading = false } = {},
) {
  const { id = "" } = useParams();
  const validId = /^[1-9]\d*$/.test(id);
  const [result, setResult] = useState<DetailResult<T>>();
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(() => ({ id, attempt }), [id, attempt]);
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    if (!validId) return;
    const controller = new AbortController();

    async function loadDetail() {
      try {
        const detail = await getDetail(request.id, controller.signal);
        if (!controller.signal.aborted) setResult({ request, detail });
      } catch (error) {
        if (controller.signal.aborted) return;

        const apiError = axios.isAxiosError<{ message?: string }>(error) ? error : null;
        const notFound = apiError?.response?.status === 404;
        const message = apiError ? apiError.response?.data?.message : error instanceof Error ? error.message : undefined;
        setResult({
          request,
          notFound,
          error: notFound ? notFoundMessage : message || loadErrorMessage,
        });
      }
    }

    void loadDetail();
    return () => controller.abort();
  }, [getDetail, loadErrorMessage, notFoundMessage, request, validId]);

  const currentResult = result?.request === request ? result : undefined;
  const displayedResult = currentResult ?? (keepDetailWhileLoading && result?.request.id === id ? result : undefined);
  const failure = currentResult && "error" in currentResult ? currentResult : undefined;

  return {
    detail: displayedResult && "detail" in displayedResult ? displayedResult.detail : undefined,
    error: validId ? failure?.error : notFoundMessage,
    canRetry: Boolean(failure && !failure.notFound),
    retry,
    replaceDetail: (detail: T) => setResult((current) =>
      current?.request === request ? { request, detail } : current),
  };
}
