import dayjs from "dayjs";
import { useEffect, useState } from "react";
import type { DateRange } from "react-day-picker";

type RequestState<TData> = {
  key: string;
  data?: TData;
  error?: string;
};

export default function useDashboardDateRange<TData>(
  dateRange: DateRange | undefined,
  fetchData: (params: { start_date: string; end_date: string }, signal: AbortSignal) => Promise<TData>,
  errorMessage: string,
) {
  const startDate = dateRange?.from ? dayjs(dateRange.from).format("YYYY-MM-DD") : undefined;
  const endDate = dateRange?.to ? dayjs(dateRange.to).format("YYYY-MM-DD") : undefined;
  const key = startDate && endDate ? `${startDate}/${endDate}` : undefined;
  const [request, setRequest] = useState<RequestState<TData>>();

  useEffect(() => {
    if (!startDate || !endDate || !key) return;

    const controller = new AbortController();
    fetchData({ start_date: startDate, end_date: endDate }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRequest({ key, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setRequest({ key, error: errorMessage });
      });

    return () => controller.abort();
  }, [startDate, endDate, key, fetchData, errorMessage]);

  const currentRequest = request?.key === key ? request : undefined;

  return {
    data: currentRequest?.data,
    error: currentRequest?.error,
    loading: Boolean(key && !currentRequest),
  };
}
