import dayjs from "dayjs";
import { useEffect, useState } from "react";
import type { DateRange } from "react-day-picker";
import { getDashboardOverview } from "../service/dashboard-overview-service";
import type { DashboardOverviewData, OverviewStatusOption } from "../types/dashboard-overview";

type OverviewRequest = {
  key: string;
  data?: DashboardOverviewData;
  error?: string;
};

export default function useDashboardOverview(dateRange: DateRange | undefined, status: string) {
  const startDate = dateRange?.from ? dayjs(dateRange.from).format("YYYY-MM-DD") : undefined;
  const endDate = dateRange?.to ? dayjs(dateRange.to).format("YYYY-MM-DD") : undefined;
  const key = startDate && endDate ? `${startDate}/${endDate}/${status}` : undefined;
  const [request, setRequest] = useState<OverviewRequest>();
  const [statusOptions, setStatusOptions] = useState<OverviewStatusOption[]>([]);

  useEffect(() => {
    if (!startDate || !endDate || !key) return;

    const controller = new AbortController();
    getDashboardOverview({ start_date: startDate, end_date: endDate, status }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setRequest({ key, data });
        if (status === "all") setStatusOptions(data.status_options);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRequest({ key, error: "Gagal memuat data Overview." });
      });

    return () => controller.abort();
  }, [startDate, endDate, key, status]);

  const currentRequest = request?.key === key ? request : undefined;

  return {
    data: currentRequest?.data,
    error: currentRequest?.error,
    loading: Boolean(key && !currentRequest),
    statusOptions,
  };
}
