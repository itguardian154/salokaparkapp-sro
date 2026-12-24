import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import TablePagination from "@/components/data-table/table-pagination";
import { dataTableFeatures } from "@/components/data-table/table-features";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTable, type ColumnDef, type ColumnVisibilityState } from "@tanstack/react-table";
import { useMemo, useState } from "react";

type DepositTableProps<T extends { id: number }> = {
  records?: T[];
  columns: ColumnDef<typeof dataTableFeatures, T, unknown>[];
  titleLabel: string;
  fullWidthColumns?: readonly string[];
  emptyMessage: string;
  loadingMessage?: string;
  error?: string;
};

export default function DepositTable<T extends { id: number }>({
  records,
  columns,
  titleLabel,
  fullWidthColumns,
  emptyMessage,
  loadingMessage,
  error,
}: DepositTableProps<T>) {
  const isMobile = useIsMobile();
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const total = records?.length ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, lastPage);
  const offset = (currentPage - 1) * pageSize;
  const data = useMemo(() => records?.slice(offset, offset + pageSize) ?? [], [records, offset, pageSize]);

  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber: offset + 1 },
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  if (error || loadingMessage || total === 0) {
    return (
      <p role={error ? "alert" : loadingMessage ? "status" : undefined} className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
        {error || loadingMessage || emptyMessage}
      </p>
    );
  }

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border">
      <div className="shrink-0 border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
        <TablePagination
          leftSlot={<ColumnVisibility table={table} />}
          itemPerPage={pageSize}
          setItemPerPage={(size) => {
            setPage(1);
            setPageSize(size);
          }}
          currentPage={currentPage}
          lastPage={lastPage}
          fromPage={offset + 1}
          toPage={Math.min(offset + pageSize, total)}
          totalData={total}
          onPrev={() => setPage(currentPage - 1)}
          onNext={() => setPage(currentPage + 1)}
        />
      </div>

      {isMobile ? (
        <div className="p-3 md:hidden">
          <MobileDataCard
            table={table}
            titleKey="id"
            titleLabel={titleLabel}
            fullWidthColumns={fullWidthColumns}
            emptyTitle={emptyMessage}
            emptyDescription=""
          />
        </div>
      ) : (
        <div className="hidden min-w-0 flex-col md:flex">
          <DataTable
            table={table}
            cellClassName="px-3 py-2"
            containerClassName="min-w-max"
            getBodyCellClassName={(columnId) => columnId === "status" ? "min-w-36 text-center" : ""}
          />
        </div>
      )}
    </div>
  );
}
