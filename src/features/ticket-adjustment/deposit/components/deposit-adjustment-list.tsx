import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import TablePagination from "@/components/data-table/table-pagination";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useErrorToast } from "../../hooks/use-error-toast";
import { getDepositAdjustmentColumns } from "../columns";
import { useDepositAdjustments } from "../hooks/use-deposit-adjustments";

export default function DepositAdjustmentList({ depositId }: { depositId: number }) {
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const { response, error, loading, pageSize, setPage, setPageSize } = useDepositAdjustments(depositId);
  useErrorToast(error);
  const data = useMemo(() => response?.data ?? [], [response]);
  const columns = useMemo(() => getDepositAdjustmentColumns(), []);
  const meta = response?.meta;

  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber: meta?.from ?? 1 },
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  if (error || loading) {
    return (
      <p role={error ? "alert" : "status"} className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
        {error || "Memuat penyesuaian deposit..."}
      </p>
    );
  }

  if (!data.length) {
    return (
      <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
        Belum ada penyesuaian deposit.
      </p>
    );
  }

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border">
      {meta && (
        <div className="shrink-0 border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
          <TablePagination
            leftSlot={<ColumnVisibility table={table} />}
            itemPerPage={pageSize}
            setItemPerPage={setPageSize}
            currentPage={meta.current_page}
            lastPage={meta.last_page}
            fromPage={meta.from ?? 0}
            toPage={meta.to ?? 0}
            totalData={meta.total}
            onPrev={() => setPage(meta.current_page - 1)}
            onNext={() => setPage(meta.current_page + 1)}
          />
        </div>
      )}

      <div className="hidden min-w-0 flex-col md:flex">
        <DataTable
          table={table}
          cellClassName="px-3 py-2"
          containerClassName="min-w-max"
          getBodyCellClassName={(columnId) => columnId === "status" ? "min-w-36 text-center" : ""}
        />
      </div>
      <div className="p-3 md:hidden">
        <MobileDataCard
          table={table}
          titleKey="id"
          titleLabel="ID Penyesuaian"
          fullWidthColumns={["details", "notes", "status"]}
          emptyTitle="Belum ada penyesuaian deposit"
          emptyDescription=""
        />
      </div>
    </div>
  );
}
