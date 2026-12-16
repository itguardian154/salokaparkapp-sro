import {
  columnVisibilityFeature,
  createPaginatedRowModel,
  metaHelper,
  rowPaginationFeature,
  tableFeatures,
} from "@tanstack/react-table";

export const dataTableFeatures = tableFeatures({
  tableMeta: metaHelper<{ firstRowNumber?: number | null }>(),
  columnVisibilityFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});
