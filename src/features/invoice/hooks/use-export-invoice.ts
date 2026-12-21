import { useFileDownload } from "@/hooks/use-file-download";
import { exportInvoices } from "../service/invoice-service";
import type { InvoiceExportParams } from "../types/invoice";

export function useExportInvoice() {
  return useFileDownload<InvoiceExportParams>(
    exportInvoices,
    ({ date_from, date_to }) => `invoice-${date_from}-${date_to}.xlsx`,
    "Gagal export invoice",
  );
}
