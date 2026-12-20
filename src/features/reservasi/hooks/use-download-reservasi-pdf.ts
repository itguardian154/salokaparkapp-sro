import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { downloadReservasiPdf } from "../service/reservasi-service";

export function useDownloadReservasiPdf(
  salesOrderId: number | null,
  salesOrderNumber?: string | null,
) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), [salesOrderId]);

  const handleDownloadPdf = async () => {
    if (salesOrderId === null || requestRef.current) return;

    const controller = new AbortController();
    requestRef.current = controller;
    setDownloadingPdf(true);

    try {
      const pdf = await downloadReservasiPdf(String(salesOrderId), controller.signal);
      if (controller.signal.aborted) return;

      const filename = (salesOrderNumber || `reservasi-${salesOrderId}`)
        .replace(/[<>:"/\\|?*]+/g, "-")
        .trim();
      const downloadUrl = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `${filename || `reservasi-${salesOrderId}`}.pdf`;

      try {
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.add({
          title: "Gagal mengunduh reservasi",
          description: error instanceof Error ? error.message : "Terjadi kesalahan saat mengunduh PDF reservasi.",
          type: "error",
        });
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setDownloadingPdf(false);
      }
    }
  };

  return { downloadingPdf, handleDownloadPdf };
}
