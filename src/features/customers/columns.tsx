import type { ColumnDef } from "@tanstack/react-table";

import type { dataTableFeatures } from "@/components/data-table/table-features";
import { Badge } from "@/components/ui/badge";
import DropdownActions from "@/components/dropdown-action";

import type { CustomerRecord } from "./types/customer";

export function getCustomerColumns(
  onDetail: (record: CustomerRecord) => void,
  onEdit: (record: CustomerRecord) => void,
  canEdit: boolean,
): ColumnDef<typeof dataTableFeatures, CustomerRecord, unknown>[] {
  return [
    {
      id: "number",
      header: () => <div className="text-center">#</div>,
      cell: ({ row, table }) => (
        <div className="lg:text-center">
          {row.index + (table.options.meta?.firstRowNumber || 1)}
        </div>
      ),
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: "Nama Customer",
    },


    {
      accessorKey: "segment",
      header: "Segment",
      cell: ({ row }) => row.original.segment?.name ?? "-",
    },
    {
      accessorKey: "phone",
      header: "WhatsApp",
    },
    {
      accessorKey: "province_name",
      header: "Provinsi",
      cell: ({ row }) => row.original.province_name || "-",
    },
    {
      accessorKey: "city_name",
      header: "Kota",
      cell: ({ row }) => row.original.city_name || "-",
    },
    {
      accessorKey: "is_active",
      header: "Status Customer",
      cell: ({ getValue }) => {
        const status = getValue<CustomerRecord["is_active"]>();
        const variant = status ? "success" : "warning";

        return (
          <div className="flex lg:justify-center">
            <Badge variant={variant}>
              {status ? "Aktif" : "Nonaktif"}
            </Badge>
          </div>
        );
      },
    },
    {
      id: "aksi",
      header: "Aksi",
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          <DropdownActions
            onDetail={() => onDetail(row.original)}
            onEdit={
              canEdit
                ? () => onEdit(row.original)
                : undefined
            }
          />
        </div>
      ),
    },
  ];
}
