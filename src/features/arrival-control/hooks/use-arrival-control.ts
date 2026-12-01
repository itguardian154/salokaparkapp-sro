import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_ARRIVAL_CONTROL_PER_PAGE,
  getArrivalControl,
} from "../service/arrival-control-service";
import type { ArrivalControlData } from "../types/arrival-control";

const useArrivalControl = (perPage = DEFAULT_ARRIVAL_CONTROL_PER_PAGE) => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [result, setResult] = useState<{
    perPage: number;
    refreshKey: number;
    data: ArrivalControlData | null;
    error: string | null;
  } | null>(null);

  const refetch = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchArrivalControl = async () => {
      try {
        const data = await getArrivalControl(perPage, controller.signal);
        if (!controller.signal.aborted) {
          setResult({ perPage, refreshKey, data, error: null });
        }
      } catch (requestError) {
        if (controller.signal.aborted) return;

        setResult({
          perPage,
          refreshKey,
          data: null,
          error:
            requestError instanceof Error
              ? requestError.message
              : "Gagal mengambil data Arrival Control.",
        });
      }
    };

    void fetchArrivalControl();
    return () => controller.abort();
  }, [perPage, refreshKey]);

  const loading = result?.perPage !== perPage || result.refreshKey !== refreshKey;

  return {
    data: result?.perPage === perPage ? result.data : null,
    loading,
    error: loading ? null : result?.error ?? null,
    refetch,
  };
};

export default useArrivalControl;
