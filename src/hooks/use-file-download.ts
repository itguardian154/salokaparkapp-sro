import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";

export function useFileDownload<T>(
  download: (params: T, signal: AbortSignal) => Promise<Blob>,
  getFilename: (params: T) => string,
  errorTitle: string,
) {
  const [exporting, setExporting] = useState(false);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  async function handleExport(params: T) {
    if (requestRef.current) return false;

    const controller = new AbortController();
    requestRef.current = controller;
    setExporting(true);

    try {
      const file = await download(params, controller.signal);
      if (controller.signal.aborted) return false;

      const downloadUrl = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = getFilename(params);

      try {
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      }
      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.add({
          title: errorTitle,
          description: error instanceof Error ? error.message : "Terjadi kesalahan saat mengunduh file.",
          type: "error",
        });
      }
      return false;
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        if (!controller.signal.aborted) setExporting(false);
      }
    }
  }

  return { exporting, handleExport };
}
