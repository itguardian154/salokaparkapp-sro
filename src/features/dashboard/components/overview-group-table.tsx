import { Clock, Ticket } from "lucide-react";
import type { GroupOrder } from "../data/overview-data";
import OverviewOperationalRow from "./overview-operational-row";

export default function OverviewGroupTable({ orders }: { orders: GroupOrder[] }) {
  if (orders.length === 0) {
    return <p className="px-3 py-10 text-center text-sm text-slate-500">Tidak ada jadwal rombongan pada tanggal ini.</p>;
  }

  return (
    <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
      {orders.map((order, index) => (
        <OverviewOperationalRow
          key={order.id}
          index={index}
          group={order.group}
          detail={
            <>
              <Clock size={14} className="shrink-0 text-emerald-500" aria-hidden="true" />
              {order.arrivalTime} <span aria-hidden="true">•</span> {order.pax} Pax
              <span aria-hidden="true">•</span> {order.visitorIds} ID Visitor
            </>
          }
          trailing={
            <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Ticket size={17} className="text-emerald-500" aria-hidden="true" />
              {order.tickets} Tiket
            </span>
          }
        />
      ))}
    </ul>
  );
}
