import { useFileDownload } from "@/hooks/use-file-download";
import { exportReport } from "../service/report-service";
import type { ReportPeriod } from "../types/reports";

export function useExportReport() {
  return useFileDownload<ReportPeriod>(
    exportReport,
    ({ date_from, date_to }) => `report-sro-${date_from}-${date_to}.xlsx`,
    "Gagal export report",
  );
}
