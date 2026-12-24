import { useEffect, useState } from "react";
import { getApiErrorMessage } from "@/lib/api-error";
import { getDepositAdjustments } from "../service/deposit-service";
import type { DepositAdjustmentRecord } from "../types/deposit";

type AdjustmentListResult = {
  depositId: number;
  refreshVersion: number;
  records?: DepositAdjustmentRecord[];
  error?: string;
};

export function useDepositAdjustments(depositId: number, refreshVersion: number) {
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

        setResult({ depositId, refreshVersion, records });
      } catch (error) {
        if (controller.signal.aborted) return;
        setResult({ depositId, refreshVersion, error: getApiErrorMessage(error, "Gagal memuat daftar penyesuaian deposit.") });
      }
    }

    void loadAdjustments();
    return () => controller.abort();
  }, [depositId, refreshVersion]);

  const current = result?.depositId === depositId && result.refreshVersion === refreshVersion ? result : undefined;
  return {
    records: current?.records,
    error: current?.error,
    loading: !current,
  };
}
