import { Badge } from "@/components/ui/badge";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { FaUserEdit } from "react-icons/fa";
import type { PaymentMethodRecord } from "./types/payment-method";

export function getMethodColumns(
  onSelect: (id: number, mode: "detail" | "edit") => void,
  firstRowNumber = 1,
  canEdit = false,
): ColumnDef<
  typeof dataTableFeatures,
  PaymentMethodRecord,
  unknown
>[] {
  return [
    {
      id: "number",
      header: () => <div className="text-center">#</div>,
      cell: ({ row }) => <div className="text-center">{firstRowNumber + row.index}</div>,
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: "Nama",
      cell: ({ row }) => {
        return (
          <div className="uppercase">
           {row.original.name}
          </div>
        );
      },
    },
    {
      accessorKey: "type",
      header: "Tipe",
       cell: ({ row }) => {
        return (
          <div className="capitalize">
           {row.original.type == "guarantee_letter" ? "Surat Keterangan" : row.original.type}
          </div>
        );
      },
    },
    {
      accessorKey: "account_number",
      header: "Nomor Rekening",
      cell: ({ row }) => row.original.account_number ?? "-",
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        return (
          <div className="flex justify-center">
            <Badge variant={row.original.is_active ? "success" : "warning"}>
              {row.original.is_active ? "Aktif" : "Nonaktif"}
            </Badge>
          </div>
        );
      },
    },
    {
      id: "aksi",
      header: "Aksi",
      cell: ({ row }) => canEdit ? (
        <div className="flex justify-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Button
                  variant="litleSekunder"
                  size="litle"
                  aria-label="Edit Metode pembayaran"
                  onClick={() => onSelect(row.original.id, "edit")}
                >
                  <FaUserEdit />
                </Button>
              </TooltipTrigger>

              <TooltipContent>
                <p>Edit metode pembayaran</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      ) : null,
    },
  ];
}
