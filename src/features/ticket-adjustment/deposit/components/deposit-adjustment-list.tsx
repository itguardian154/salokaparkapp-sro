import { useMemo } from "react";
import { useErrorToast } from "../../hooks/use-error-toast";
import { getDepositAdjustmentColumns } from "../columns";
import { useDepositAdjustments } from "../hooks/use-deposit-adjustments";
import DepositTable from "./deposit-table";

type DepositAdjustmentListProps = {
  depositId: number;
  refreshVersion: number;
  onRefresh: () => void;
};

export default function DepositAdjustmentList({ depositId, refreshVersion, onRefresh }: DepositAdjustmentListProps) {
  const { records, error, loading } = useDepositAdjustments(depositId, refreshVersion);
  useErrorToast(error);
  const columns = useMemo(() => getDepositAdjustmentColumns(onRefresh), [onRefresh]);

  return (
    <DepositTable
      records={records}
      columns={columns}
      titleLabel="ID Penyesuaian"
      fullWidthColumns={["details", "notes", "status"]}
      emptyMessage="Belum ada penyesuaian deposit."
      loadingMessage={loading ? "Memuat penyesuaian deposit..." : undefined}
      error={error}
    />
  );
}
