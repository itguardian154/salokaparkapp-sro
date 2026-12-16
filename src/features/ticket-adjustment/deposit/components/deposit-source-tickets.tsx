import { formatRupiah } from "@/lib/utils";
import type { DepositSource } from "../types/deposit";

export default function DepositSourceTickets({
  tickets,
  className,
}: {
  tickets: NonNullable<DepositSource["tickets"]>;
  className?: string;
}) {
  return (
    <details className={className}>
      <summary className="cursor-pointer font-medium">Tiket ({tickets.length})</summary>
      <ul className="mt-2 max-h-52 divide-y overflow-y-auto">
        {tickets.map((ticket) => (
          <li key={ticket.barcode} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2">
            <span className="break-all font-mono text-xs">{ticket.barcode}</span>
            <span className="shrink-0">{formatRupiah(ticket.unit_price)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
