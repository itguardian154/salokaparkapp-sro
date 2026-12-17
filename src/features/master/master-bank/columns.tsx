import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { FaUserEdit } from "react-icons/fa";
import type { ColumnDef } from "@tanstack/react-table";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { AkunBankRecord } from "./types/akun-bank";

export function getMasterAkunBankColumns(
  onEdit: (record: AkunBankRecord) => void,
  canEdit: boolean,
): ColumnDef<typeof dataTableFeatures, AkunBankRecord, unknown>[] {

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
      accessorKey: "account_name",
      header: "Nama Pemilik Rekening",
    },
     {
      accessorKey: "account_number",
      header: "Nomor Rekening",
    },
    {
      accessorKey: "bank_name",
      header: "Nama Bank",
    },
   {
      accessorKey: "branch_name",
      header: "Cabang",
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ getValue }) => {
        const status = getValue<AkunBankRecord["is_active"]>();

        const variant = status ? "success" : "warning";

        return (
          <div className="flex lg:justify-center">
            {" "}
            <Badge variant={variant}>
              {status ? "Aktif" : "Nonaktif"}
            </Badge>{" "}
          </div>
        );
      },
    },
    {
      id: "aksi",
      header: "Aksi",
      cell: ({ row }) => (
        <div className="flex justify-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="litleSekunder"
                    size="litle"
                    onClick={canEdit ? () => onEdit(row.original) : undefined}
                    aria-label="Edit akun bank"
                  >
                    <FaUserEdit />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>
                  <p>Edit akun bank</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
        </div>
      ),
    },
  ];
}
