import { useCallback, useEffect, useState } from "react";
import { getPermission } from "../service/role-akses-service";
import type { RoleAksesPermission } from "../types/role-akses";

const usePermission = () => {
  const [dataPermission, setDataPermission] = useState<
    RoleAksesPermission[]
  >([]);
  const [loadingPermission, setLoadingPermission] = useState(true);
  const [errorPermission, setErrorPermission] = useState<string | null>(null);

  const refetchPermission = useCallback(async (signal?: AbortSignal) => {
    setLoadingPermission(true);
    setErrorPermission(null);

    try {
      const firstPage = await getPermission(1, signal);
      if (signal?.aborted) return;

      const permissions = new Map(firstPage.data.map((permission) => [permission.id, permission]));
      const lastPage = firstPage.meta?.last_page ?? 1;

      for (let page = 2; page <= lastPage; page += 1) {
        const response = await getPermission(page, signal);
        if (signal?.aborted) return;

        for (const permission of response.data) {
          permissions.set(permission.id, permission);
        }
      }

      setDataPermission([...permissions.values()]);
    } catch (error) {
      if (signal?.aborted) return;

      setErrorPermission(
        error instanceof Error
          ? error.message
          : "Gagal memuat permission.",
      );
    } finally {
      if (!signal?.aborted) {
        setLoadingPermission(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void refetchPermission(controller.signal);

    return () => controller.abort();
  }, [refetchPermission]);

  return {
    dataPermission,
    loadingPermission,
    errorPermission,
    refetchPermission,
  };
};

export default usePermission;
