import { getReservasiDetail } from "@/features/reservasi/service/reservasi-service";
import { useEffect, useRef, useState } from "react";
import type { RescheduleRecord } from "../types/reschedule";

const batchSize = 4;

export function useRescheduleArrivalDates(records?: RescheduleRecord[]) {
  const [arrivalDates, setArrivalDates] = useState<Partial<Record<number, string | null>>>({});
  const loadedOrders = useRef(new Set<number>());

  useEffect(() => {
    if (!records?.length) return;

    const orderIds = [...new Set(records
      .filter((record) => !record.sales_order?.arrival_date && !loadedOrders.current.has(record.sales_order_id))
      .map((record) => record.sales_order_id)
      .filter((id) => Number.isSafeInteger(id) && id > 0))];
    if (!orderIds.length) return;

    const controller = new AbortController();

    async function loadArrivalDates() {
      for (let offset = 0; offset < orderIds.length; offset += batchSize) {
        const dates = await Promise.allSettled(orderIds.slice(offset, offset + batchSize).map(async (id) => {
          const order = await getReservasiDetail(String(id), controller.signal);
          return [id, order.arrival_date ?? null] as const;
        }));
        if (controller.signal.aborted) return;

        const loadedDates = dates.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
        if (loadedDates.length) {
          loadedDates.forEach(([id]) => loadedOrders.current.add(id));
          setArrivalDates((current) => ({ ...current, ...Object.fromEntries(loadedDates) }));
        }
      }
    }

    void loadArrivalDates();
    return () => controller.abort();
  }, [records]);

  return arrivalDates;
}
