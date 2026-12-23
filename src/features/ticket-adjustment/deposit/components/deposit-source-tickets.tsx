import { formatRupiah } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import type { DepositSource } from "../types/deposit";

export default function DepositSourceTickets({
  tickets,
  className,
}: {
  tickets: NonNullable<DepositSource["tickets"]>;
  className?: string;
}) {
  const totalTicketPrice = tickets.reduce(
    (total, ticket) => total + Number(ticket.unit_price ?? 0),
    0,
  );

  return (
    <details className={`group text-sm ${className ?? ""}`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/30 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 font-medium">
          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden="true" />
          Daftar Tiket ({tickets.length.toLocaleString("id-ID")})
        </span>
        <span className="text-xs text-muted-foreground">
          Total <span className="font-semibold text-foreground">{formatRupiah(totalTicketPrice)}</span>
        </span>
      </summary>
      <div className="border-t px-4 pb-3">
        <div className="flex justify-between gap-3 py-2 text-xs text-muted-foreground">
          <span>Barcode</span>
          <span>Harga Satuan</span>
        </div>
        <ul className="max-h-52 divide-y overflow-y-auto border-t">
          {tickets.map((ticket, index) => (
            <li key={`${ticket.barcode}-${index}`} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
              <span className="break-all font-mono text-xs">{ticket.barcode || "-"}</span>
              <span className="shrink-0 text-xs font-medium tabular-nums">{formatRupiah(ticket.unit_price)}</span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
