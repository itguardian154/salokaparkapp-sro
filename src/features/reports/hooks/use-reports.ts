import axios from "axios";
import { useEffect, useState } from "react";
import { getReport } from "../service/report-service";
import type { ReportQueryParams, ReportResponse, ReportsRecord } from "../types/reports";

const emptyRows: ReportsRecord[] = [];

export function useReports(request: ReportQueryParams) {
  const [result, setResult] = useState<{
    request: ReportQueryParams;
    response?: ReportResponse;
    error?: string;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await getReport(request, controller.signal);
        if (!controller.signal.aborted) setResult({ request, response });
      } catch (error) {
        if (controller.signal.aborted) return;
        const message = axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message ?? error.message
          : error instanceof Error ? error.message : "Gagal memuat report.";
        setResult({ request, error: message });
      }
    }
    void load();
    return () => controller.abort();
  }, [request]);

  const current = result?.request === request ? result : undefined;
  return {
    rows: current?.response?.data.rows ?? emptyRows,
    pagination: current?.response?.data.pagination,
    loading: !current,
    error: current?.error,
  };
}
