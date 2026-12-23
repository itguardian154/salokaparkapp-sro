import { useEffect, useMemo, useState } from "react";
import { getApiErrorMessage } from "@/lib/api-error";
import { getDepositAdjustments } from "../service/deposit-service";
import type { DepositAdjustmentListResponse, DepositAdjustmentRecord } from "../types/deposit";

type AdjustmentListResult = {
  depositId: number;
  records?: DepositAdjustmentRecord[];
  error?: string;
};

export function useDepositAdjustments(depositId: number) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [result, setResult] = useState<AdjustmentListResult>();

  useEffect(() => {
    const controller = new AbortController();

    async function loadAdjustments() {
      try {
        const params = { page: 1, per_page: 100 };
        const response = await getDepositAdjustments(params, controller.signal);
        if (controller.signal.aborted) return;

        const lastPage = Math.max(1, response.meta?.last_page ?? 1);
        const belongsToDeposit = (record: DepositAdjustmentRecord) =>
          String(record.deposit_id) === String(depositId);
        const records = response.data.filter(belongsToDeposit);

        // Filter every API page before paginating adjustments for this deposit.
        for (let nextPage = 2; nextPage <= lastPage; nextPage += 1) {
          const next = await getDepositAdjustments({ ...params, page: nextPage }, controller.signal);
          if (controller.signal.aborted) return;
          records.push(...next.data.filter(belongsToDeposit));
        }

        setResult({ depositId, records });
      } catch (error) {
        if (controller.signal.aborted) return;
        setResult({ depositId, error: getApiErrorMessage(error, "Gagal memuat daftar penyesuaian deposit.") });
      }
    }

    void loadAdjustments();
    return () => controller.abort();
  }, [depositId]);

  const current = result?.depositId === depositId ? result : undefined;
  const response = useMemo<DepositAdjustmentListResponse | undefined>(() => {
    if (!current?.records) return undefined;

    const total = current.records.length;
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, lastPage);
    const offset = (currentPage - 1) * pageSize;

    return {
      data: current.records.slice(offset, offset + pageSize),
      meta: {
        current_page: currentPage,
        last_page: lastPage,
        from: total ? offset + 1 : null,
        to: total ? Math.min(offset + pageSize, total) : null,
        total,
      },
    };
  }, [current, page, pageSize]);

  return {
    response,
    error: current?.error,
    loading: !current,
    pageSize,
    setPage,
    setPageSize: (size: number) => {
      setPage(1);
      setPageSize(size);
    },
  };
}
