import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import API_URLS from "@/config/env";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { ExternalLink, Image, Trash2 } from "lucide-react";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { InvoicePaymentRow, PaymentAttachment } from "./types/invoice";
import { useEffect, useState } from "react";
import { FaUserEdit } from "react-icons/fa";

const paymentMethodLabel = (method: string) => {
  const labels: Record<string, string> = {
    cash: "Tunai",
    Tunai: "Tunai",
    tunai: "Tunai",
    transfer: "Transfer",
    deposit: "Deposit",
    guarantee_letter: "Surat Keterangan",
    other: "Lainnya",
  };

  return labels[method] ?? (method || "-");
};

const resolveAttachmentUrl = (url: string) => {
  if (/^https?:\/\//i.test(url)) return url;

  const backendUrl = API_URLS.sro.replace(/api\/?$/, "");

  return new URL(url.replace(/^\/+/, ""), backendUrl).toString();
};

function PaymentAttachmentCell({ payment }: { payment: InvoicePaymentRow }) {
  const [preview, setPreview] = useState<PaymentAttachment | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const proofUrl = payment.proofUrl || (!payment.pending ? payment.proof : "");
  const savedAttachments = payment.attachments?.length
    ? payment.attachments
    : proofUrl
      ? [{ name: payment.proof || "Lampiran", url: proofUrl }]
      : [];
  const proofFiles = payment.proofFiles ?? [];
  const previewUrl = preview?.url;

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const showPreview = (attachment: PaymentAttachment) => {
    setPreviewFailed(false);
    setPreview(attachment);
  };

  if (!savedAttachments.length && !proofFiles.length) return payment.proof || "-";

  const filePath = preview ? `${preview.name} ${preview.url.split(/[?#]/)[0]}` : "";
  const isPdf = preview?.mimeType === "application/pdf" || /\.pdf(?:\s|$)/i.test(filePath);
  const isImage = preview?.mimeType?.startsWith("image/") || /\.(?:jpe?g|png|webp|gif|avif|bmp|svg)(?:\s|$)/i.test(filePath);

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-1">
        {savedAttachments.map((attachment, index) => (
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
        {proofFiles.map((file, index) => (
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

export const getInvoicePaymentColumns = (actions?: {
  disabled?: boolean;
  onEdit?: (payment: InvoicePaymentRow) => void;
  onDelete?: (payment: InvoicePaymentRow) => void;
}): ColumnDef<typeof dataTableFeatures, InvoicePaymentRow, unknown>[] => [
  {
    accessorKey: "paymentDate",
    header: "Tanggal",
    cell: ({ row }) =>
      row.original.paymentDate ? formatTanggal(row.original.paymentDate) : "-",
  },
  {
    accessorKey: "paymentType",
    header: "Tipe Pembayaran",
    cell: ({ row }) => {
      const paymentType = (
        row.original.paymentTypeValue ??
        row.original.paymentType ??
        ""
      )
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

      return paymentType === "surat_keterangan"
        ? "Surat Keterangan"
        : "Bukti Bayar";
    },
  },
  {
    accessorKey: "paymentMethod",
    header: "Metode",
    cell: ({ row }) =>
      row.original.paymentMethodDetails?.name?.trim() ||
      paymentMethodLabel(row.original.paymentMethod),
  },
  {
    accessorKey: "accountHolderName",
    header: "Pengirim",
    cell: ({ row }) =>
      [row.original.fromBank, row.original.accountHolderName || "-"]
        .filter(Boolean)
        .join(" atas nama ") || "-",
  },
  {
    accessorKey: "bank",
    header: "Rekening Saloka",
    cell: ({ row }) => [
      row.original.paymentMethodDetails?.account_number?.trim() ||
          row.original.toBank || "-",
    ],
  },
  {
    accessorKey: "amount",
    header: "Jumlah",
    cell: ({ row }) =>
      row.original.amount == null ? "-" : formatRupiah(row.original.amount),
  },
  {
    accessorKey: "notes",
    header: "Catatan",
    cell: ({ row }) => row.original.notes || "-",
  },
  {
    accessorKey: "proof",
    header: "Lampiran",
    cell: ({ row }) => <PaymentAttachmentCell payment={row.original} />,
  },
  {
    accessorKey: "actions",
    header: "Aksi",
    cell: ({ row }) =>
      row.original.editable === false ? (
        "-"
      ) : (
        <div className="flex justify-center items-center gap-1">
          <Button
            type="button"
            variant="litleSekunder"
            size="icon"
            aria-label="Ubah pembayaran"
            disabled={actions?.disabled}
            onClick={() => actions?.onEdit?.(row.original)}
          >
            <FaUserEdit className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="litleRed"
            size="icon"
            aria-label="Hapus pembayaran"
            disabled={actions?.disabled}
            onClick={() => actions?.onDelete?.(row.original)}
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      ),
  },
];
