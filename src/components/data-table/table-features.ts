import {
  columnVisibilityFeature,
  createPaginatedRowModel,
  metaHelper,
  rowPaginationFeature,
  tableFeatures,
} from "@tanstack/react-table";

export const dataTableFeatures = tableFeatures({
  columnMeta: metaHelper<{
    alignment?: "left" | "center" | "right";
    numeric?: boolean;
  }>(),
  columnVisibilityFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});
