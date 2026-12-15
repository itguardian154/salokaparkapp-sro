import { formatRupiah } from "@/lib/utils";
import type { DepositTicketPreview as Preview } from "../types/deposit";

export default function DepositTicketPreview({ preview }: { preview: Preview }) {
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 rounded-lg border p-3 sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">Tiket valid</dt>
          <dd className="text-sm font-semibold">{preview.valid_count.toLocaleString("id-ID")}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Tiket tidak valid</dt>
          <dd className="text-sm font-semibold">{preview.invalid_count.toLocaleString("id-ID")}</dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-xs text-muted-foreground">Total Deposit</dt>
          <dd className="break-words text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            {formatRupiah(preview.total_amount)}
          </dd>
        </div>
      </dl>
      {preview.tickets.length > 0 && (
        <details className="rounded-lg border p-3 text-sm">
          <summary className="cursor-pointer font-medium">Tiket dari Preview</summary>
          <ul className="mt-2 max-h-48 divide-y overflow-y-auto">
            {preview.tickets.map((ticket, index) => (
              <li key={`${index}-${ticket}`} className="break-all py-2">{ticket}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
