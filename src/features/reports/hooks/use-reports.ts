import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { getReport } from "../service/report-service";
import type { ReportFilters, ReportQueryParams, ReportResponse } from "../types/reports";
import { filterReportRows } from "../utils/report-utils";

export function useReports(params: ReportQueryParams, filters: ReportFilters) {
  const { approval_status, payment_status, date_from, date_to } = params;
  const request = useMemo(() => ({ approval_status, payment_status, date_from, date_to }), [
    approval_status, payment_status, date_from, date_to,
  ]);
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
  const rows = useMemo(() => filterReportRows(current?.response?.data.rows ?? [], filters), [current, filters]);
  return { rows, loading: !current, error: current?.error, response: current?.response };
}
