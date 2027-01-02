import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import API_URLS from "@/config/env";
import { ExternalLink, Image } from "lucide-react";
import { useEffect, useState } from "react";

type PreviewAttachment = {
  name: string;
  url: string;
  mimeType?: string;
};

const resolveAttachmentUrl = (url: string) => {
  if (/^https?:\/\//i.test(url)) return url;

  const backendUrl = API_URLS.sro.replace(/api\/?$/, "");

  return new URL(url.replace(/^\/+/, ""), backendUrl).toString();
};

export function AttachmentPreviewCell({
  attachments,
  files = [],
  emptyLabel = "-",
}: {
  attachments: PreviewAttachment[];
  files?: File[];
  emptyLabel?: string;
}) {
  const [preview, setPreview] = useState<PreviewAttachment | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const previewUrl = preview?.url;

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const showPreview = (attachment: PreviewAttachment) => {
    setPreviewFailed(false);
    setPreview(attachment);
  };

  if (!attachments.length && !files.length) return emptyLabel;

  const filePath = preview ? `${preview.name} ${preview.url.split(/[?#]/)[0]}` : "";
  const isPdf = preview?.mimeType === "application/pdf" || /\.pdf(?:\s|$)/i.test(filePath);
  const isImage = preview?.mimeType?.startsWith("image/") || /\.(?:jpe?g|png|webp|gif|avif|bmp|svg)(?:\s|$)/i.test(filePath);

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-1">
        {attachments.map((attachment, index) => (
          <Button
            key={`${attachment.url}-${index}`}
            type="button"
            variant="litleSekunder"
            size="litle"
            title={"Klik untuk melihat"}
            aria-label={`Tampilkan ${attachment.name}`}
            onClick={() => showPreview({ ...attachment, url: resolveAttachmentUrl(attachment.url) })}
          >
            <Image aria-hidden="true" />
          </Button>
        ))}
        {files.map((file, index) => (
          <Button
            key={`${file.name}-${index}`}
            type="button"
            variant="litleSekunder"
            size="litle"
            title={"Klik untuk melihat"}
            aria-label={`Tampilkan ${file.name}`}
            onClick={() => showPreview({ name: file.name, url: URL.createObjectURL(file), mimeType: file.type })}
          >
            <Image aria-hidden="true" />
          </Button>
        ))}
      </div>
      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent
          className="z-[100000] max-h-[90dvh] overflow-y-auto sm:max-w-3xl"
          overlayClassName="z-[100000]"
        >
          {preview && (
            <>
              <DialogTitle className="sr-only">{preview.name}</DialogTitle>
              {isPdf ? (
                <object
                  data={preview.url}
                  type="application/pdf"
                  aria-label={preview.name}
                  className="h-[65dvh] w-full rounded-md border"
                >
                  <p>Pratinjau PDF tidak tersedia.</p>
                </object>
              ) : isImage && !previewFailed ? (
                <img src={preview.url} alt={preview.name} onError={() => setPreviewFailed(true)} className="mx-auto max-h-[65dvh] max-w-full object-contain" />
              ) : (
                <p>Pratinjau lampiran tidak tersedia.</p>
              )}
              <a href={preview.url} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 underline">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Buka di tab baru
              </a>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
