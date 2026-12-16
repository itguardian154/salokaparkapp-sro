import { type RowData, type ReactTable } from "@tanstack/react-table";
import { dataTableFeatures } from "./table-features";

const columnAlignmentClasses = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

interface DataTableProps<TData extends RowData> {
  table: ReactTable<typeof dataTableFeatures, TData>;
  loading?: boolean;
  header?: React.ReactNode;
  emptyState?: React.ReactNode;
  cellClassName?: string;
  containerClassName?: string;
}

const DataTable = <TData extends RowData>({
  table,
  loading = false,
  header,
  emptyState = "Saat ini data kosong",
  cellClassName = "",
  containerClassName = "",
}: DataTableProps<TData>) => {
  const rows = table.getRowModel().rows;
  const columnCount = table.getVisibleLeafColumns().length;
  const headerGroups = header ? [] : table.getHeaderGroups();
  const hasGroupedHeaders = headerGroups.length > 1;
  const spannedHeaderIds = new Set(
    headerGroups.flatMap(({ headers }) =>
      headers.flatMap((item) =>
        item.isPlaceholder ? item.subHeaders.map((child) => child.id) : [],
      ),
    ),
  );

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-auto scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700">
      <div
        className={`w-full bg-white dark:bg-slate-800 ${containerClassName}`}
      >
        <table className="w-full border-collapse border-gray-300 dark:border-gray-600">
          {header ? (
            header
          ) : (
            <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-gray-700">
              {headerGroups.map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((item) => {
                    if (spannedHeaderIds.has(item.id)) return null;

                    // TanStack pads shorter header branches with placeholders.
                    let contentHeader = item;
                    let rowSpan = 1;
                    while (contentHeader.isPlaceholder && contentHeader.subHeaders.length === 1) {
                      contentHeader = contentHeader.subHeaders[0];
                      rowSpan += 1;
                    }
                    const alignment = contentHeader.column.columnDef.meta?.alignment ?? "center";

                    return (
                      <th
                        key={item.id}
                        colSpan={item.colSpan}
                        rowSpan={rowSpan}
                        scope={contentHeader.subHeaders.length ? "colgroup" : "col"}
                        className={`
                          p-3 align-middle text-xs font-semibold
                          border-x border-gray-200 dark:border-gray-600
                          whitespace-pre-line leading-tight
                          ${columnAlignmentClasses[alignment]}
                          ${hasGroupedHeaders ? "border-b" : "first:border-l-0 last:border-r-0"}
                        `}
                      >
                        <table.FlexRender header={contentHeader} />
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
          )}

          <tbody>
            {loading && (
              <tr>
                <td colSpan={columnCount} className="p-4 text-center">
                  <span role="status">Sedang memuat data...</span>
                </td>
              </tr>
            )}

            {!loading && rows.length === 0 && emptyState != null && (
              <tr>
                <td colSpan={columnCount} className="p-4 text-center">
                  {emptyState}
                </td>
              </tr>
            )}

            {!loading &&
              rows.map((row, index) => (
                <tr key={`${row.id}-${index}`}>
                  {row.getVisibleCells().map((cell) => {
                    const { alignment, numeric } = cell.column.columnDef.meta ?? {};
                    return (
                      <td
                        key={cell.id}
                        className={`
                          text-sm border border-gray-300 dark:border-gray-600
                          first:border-l-0 last:border-r-0
                          ${alignment ? columnAlignmentClasses[alignment] : ""}
                          ${numeric ? "tabular-nums" : ""}
                          ${cellClassName}
                        `}
                      >
                        <table.FlexRender cell={cell} />
                      </td>
                    );
                  })}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;
