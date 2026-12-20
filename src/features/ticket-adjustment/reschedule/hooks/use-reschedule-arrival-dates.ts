import { getReservasiDetail } from "@/features/reservasi/service/reservasi-service";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RescheduleRecord } from "../types/reschedule";

const batchSize = 4;

export function useRescheduleArrivalDates(records?: RescheduleRecord[]) {
  const [arrivalDates, setArrivalDates] = useState<Partial<Record<number, string | null>>>({});
  const [completedOrderIds, setCompletedOrderIds] = useState<number[]>();
  const loadedOrders = useRef(new Set<number>());
  const orderIds = useMemo(() => [...new Set((records ?? [])
    .filter((record) => !record.sales_order?.arrival_date)
    .map((record) => record.sales_order_id)
    .filter((id) => Number.isSafeInteger(id) && id > 0))], [records]);

  useEffect(() => {
    const pendingIds = orderIds.filter((id) => !loadedOrders.current.has(id));
    if (!pendingIds.length) return;

    const controller = new AbortController();

    async function loadArrivalDates() {
      for (let offset = 0; offset < pendingIds.length; offset += batchSize) {
        const dates = await Promise.allSettled(pendingIds.slice(offset, offset + batchSize).map(async (id) => {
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

      setCompletedOrderIds(orderIds);
    }

    void loadArrivalDates();
    return () => controller.abort();
  }, [orderIds]);

  const hasUnresolvedDates = orderIds.some((id) => !Object.hasOwn(arrivalDates, id));
  const isComplete = completedOrderIds === orderIds;

  return {
    arrivalDates,
    loading: hasUnresolvedDates && !isComplete,
    error: hasUnresolvedDates && isComplete
      ? "Gagal memuat tanggal kedatangan reschedule."
      : undefined,
  };
}
