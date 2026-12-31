import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/api-error";
import { useEffect, useRef, useState } from "react";
import { getDepositPrintPreview } from "../service/deposit-service";

type DepositPrintPreviewProps = {
  depositId: number;
  onClose: () => void;
};

export default function DepositPrintPreview({ depositId, onClose }: DepositPrintPreviewProps) {
  const [preview, setPreview] = useState<{ url: string; isPdf: boolean }>();
  const [error, setError] = useState<string>();
  const [htmlLoaded, setHtmlLoaded] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;

    async function loadPreview() {
      try {
        const file = await getDepositPrintPreview(depositId, controller.signal);
        if (controller.signal.aborted) return;

        url = URL.createObjectURL(file);
        setPreview({ url, isPdf: file.type.split(";")[0] === "application/pdf" });
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(error, "Gagal memuat pratinjau cetak deposit."));
        }
      }
    }

    void loadPreview();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [depositId]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="z-[100000] sm:max-w-3xl" overlayClassName="z-[100000]">
        <DialogTitle>Pratinjau Cetak Deposit</DialogTitle>

        {!preview && !error && (
          <p role="status" className="text-sm text-muted-foreground">Memuat pratinjau cetak deposit...</p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        {preview?.isPdf && (
          <>
            <object
              data={preview.url}
              type="application/pdf"
              aria-label="Pratinjau cetak deposit"
              className="h-[65dvh] w-full rounded-md border"
            >
              <p>Pratinjau PDF tidak tersedia di dialog ini.</p>
            </object>
            <a href={preview.url} target="_blank" rel="noopener noreferrer" className="w-fit text-sm underline">
              Buka PDF di tab baru untuk mencetak
            </a>
          </>
        )}
        {preview && !preview.isPdf && (
          <>
            <iframe
              ref={frameRef}
              src={preview.url}
              sandbox="allow-same-origin allow-modals"
              title="Pratinjau cetak deposit"
              className="h-[65dvh] w-full rounded-md border bg-white"
              onLoad={() => setHtmlLoaded(true)}
            />
            <Button
              variant="blue"
              className="justify-self-end"
              disabled={!htmlLoaded}
              onClick={() => frameRef.current?.contentWindow?.print()}
            >
              Cetak
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
