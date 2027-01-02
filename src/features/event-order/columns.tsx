import { Badge } from "@/components/ui/badge";
import { AttachmentPreviewCell } from "@/components/attachment-preview-cell";
import type { ColumnDef } from "@tanstack/react-table";
import type { dataTableFeatures } from "@/components/data-table/table-features";
import type { EventOrderRecord } from "./types/event-order";
import { formatDateTime, formatRupiah, formatTanggal } from "@/lib/utils";

type EventOrderColumn = ColumnDef<
  typeof dataTableFeatures,
  EventOrderRecord,
  unknown
>;

const fieldLabel = (key: string) => key.replaceAll("_", " ");

const isIdField = (key: string) => key === "id" || key.endsWith("_id");

function formatDetail(value: unknown): string {
  if (value == null || value === "") return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";

  if (Array.isArray(value)) {
    return value.length ? value.map(formatDetail).join("; ") : "-";
  }

  if (typeof value === "object") {
    return (
      Object.entries(value)
        .filter(([key]) => !isIdField(key))
        .map(([key, entry]) => `${fieldLabel(key)}: ${formatDetail(entry)}`)
        .join(", ") || "-"
    );
  }

  return String(value);
}

function descriptionText(html: string | null | undefined): string {
  if (!html) return "-";

  const template = document.createElement("template");
  template.innerHTML = html;
  template.content.querySelectorAll("script, style").forEach((node) => node.remove());
  template.content.querySelectorAll("br, p, div, li").forEach((node) => node.after("\n"));
  return template.content.textContent?.trim() || "-";
}

function detailColumn(accessorKey: string, header: string): EventOrderColumn {
  return {
    accessorKey,
    header,
    cell: ({ getValue }) => {
      const value = getValue();
      let text: string;

      if (typeof value === "string" && /_(at|date)$/.test(accessorKey)) {
        text = accessorKey.endsWith("_date")
          ? formatTanggal(value)
          : formatDateTime(value);
      } else if (
        (typeof value === "number" || typeof value === "string") &&
        /(?:price|amount|subtotal)$/.test(accessorKey)
      ) {
        text = formatRupiah(value);
      } else {
        text = formatDetail(value);
      }

      return <span className="whitespace-nowrap">{text}</span>;
    },
  };
}

function renderVoucherItems(
  vouchers:
    | readonly {
        name?: unknown;
        quantity?: unknown;
        pecahan?: unknown;
      }[]
    | null,
  showDenomination = false,
) {
  if (!vouchers?.length) return "-";

  return (
    <div className="min-w-50 space-y-2">
      {vouchers.map(({ name, quantity, pecahan }, index) => (
        <div key={index} className="space-y-1">
          <p className="font-medium">{formatDetail(name)}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
            <dt className="text-muted-foreground">Jumlah</dt>
            <dd>{formatDetail(quantity)}</dd>
            {showDenomination && (
              <>
                <dt className="text-muted-foreground">Pecahan</dt>
                <dd className="whitespace-nowrap">
                  {typeof pecahan === "number" || typeof pecahan === "string"
                    ? formatRupiah(pecahan)
                    : "-"}
                </dd>
              </>
            )}
          </dl>
        </div>
      ))}
    </div>
  );
}

const defaultDepartmentColumns = [
  "sales_order.sales_order_number",
  "sales_order.arrival_date",
  "sales_order.sales_person_name",
  "sales_order.customer_name",
  "status_label",
  "description",
  "attachments",
];

const defaultColumnSet = new Set(defaultDepartmentColumns);

const commonDepartmentColumns = [
  ...defaultDepartmentColumns,
  "shopping_voucher",
  "voucher_tour_leader",
  "meal_voucher",
  "sales_order.access_tour_leader",
];

const departmentColumns = new Map<string, ReadonlySet<string>>([
  [
    "DP005",
    new Set([...commonDepartmentColumns, "serving_locations", "serving_time"]),
  ],
  [
    "DP013",
    new Set([
      ...commonDepartmentColumns,
      "product.name",
      "is_refund",
      "ticket_print_date",
      "attachments",
      "sales_order.subtotal",
      "sales_order.discount_amount",
      "sales_order.total_amount",
      "sales_order.paid_amount",
      "sales_order.deposit_amount",
      "sales_order.payment_status",
      "sales_order.created_tickets_count",
      "sales_order.uncreated_tickets_count",
      "sales_order.total_ticket_count",
      "sales_order.ticket_printed_count",
      "sales_order.ticket_used_count",
      "sales_order.ticket_rescheduled_count",
      "sales_order.ticket_rescheduled_printed_count",
      "sales_order.ticket_addition_total",
    ]),
  ],
]);

const columns: EventOrderColumn[] = [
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
    accessorKey: "sales_order.sales_order_number",
    header: "Nomor",
    cell: ({ row }) => (
      <>
        <div className="font-mono text-md font-semibold tracking-tight text-blue-600 dark:text-blue-500">
          {row.original.sales_order.sales_order_number}
        </div>
        <div className="font-mono text-md">
          {row.original.sales_order.invoice_number}
        </div>
      </>
    ),
  },
  {
    accessorKey: "sales_order.arrival_date",
    header: "Kedatangan",
    cell: ({ row }) => (
      <div className="min-w-[180px] space-y-1">
        <Badge variant="blue" className="capitalize">
          {" "}
          {formatTanggal(row.original.sales_order.arrival_date)}
        </Badge>
        <Badge variant="blueCircle" className="capitalize">
          {row.original.sales_order.arrival_type ?? "-"}
          {" - Pukul "}
          {row.original.sales_order.arrival_time ?? "-"}
        </Badge>
      </div>
    ),
  },
  {
    accessorKey: "sales_order.sales_person_name",
    header: "Sales",
    cell: ({ row }) => (
      <div className="whitespace-nowrap">
        <p className="font-medium">
          {row.original.sales_order.sales_person_name ?? "-"}
        </p>
      </div>
    ),
  },
  detailColumn("sales_order.booking_type", "Tipe Order"),
  {
    accessorKey: "sales_order.segment_name",
    header: "Segmen",
    cell: ({ row }) => (
      <div className="whitespace-nowrap">
        <p className="font-medium">
          {row.original.sales_order.segment_name ?? "-"}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "sales_order.partner_name",
    header: "Agen/Travel",
    cell: ({ row }) => (
      <div className="min-w-[160px] space-y-1">
        <p className="font-medium">
          {row.original.sales_order.partner_name ?? "-"}
        </p>
        <p className="text-xs text-muted-foreground">
          {row.original.sales_order.partner_branch_name ?? "-"}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "sales_order.customer_name",
    header: "Customer",
    cell: ({ row }) => (
      <div className="min-w-[150px] whitespace-nowrap">
        <p className="font-medium">
          {row.original.sales_order.customer_name ?? "-"}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "product.name",
    header: "Produk",
    cell: ({ row }) => (
      <div className="min-w-50 space-y-1">
        <p className="font-mono text-md font-semibold">
          {row.original.product?.name}
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
          <dt className="text-muted-foreground">Jumlah</dt>
          <dd>{formatDetail(row.original.quantity)}</dd>
          <dt className="text-muted-foreground">Harga satuan</dt>
          <dd className="whitespace-nowrap">
            {formatRupiah(row.original.unit_price)}
          </dd>
          <dt className="text-muted-foreground">Total harga</dt>
          <dd className="whitespace-nowrap font-semibold">
            {formatRupiah(row.original.total_price)}
          </dd>
        </dl>
      </div>
    ),
  },
  {
    accessorKey: "serving_locations",
    header: "Penyajian Makanan",
    cell: ({ row }) => (
      <div className="min-w-50 space-y-2">
        <p className="font-mono text-md font-semibold uppercase">{row.original.product.name}</p>
        {row.original.serving_locations.length === 0 && "-"}
        {row.original.serving_locations.map((item, index) => (
          <dl key={item.id} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
            <dt className="text-muted-foreground">Lokasi {index +1}</dt>
            <dd>{formatDetail(item.location?.name)}</dd>
            <dt className="text-muted-foreground">Detail lokasi</dt>
            <dd>{formatDetail(item.location_detail)}</dd>
            <dt className="text-muted-foreground">Penyajian</dt>
            <dd>{formatDetail(item.serving_type?.name)}</dd>
            <dt className="text-muted-foreground">Qty</dt>
            <dd>{item.quantity == null ? "-" : `${item.quantity} porsi`}</dd>
          </dl>
        ))}
      </div>
    ),
  },
  {
    accessorKey: "serving_time",
    header: "Waktu Penyajian",
    cell: ({ row }) => (
      <div className="min-w-[120px] whitespace-nowrap">
        <p className="font-medium">{row.original.serving_time || "-"}</p>
        <p className="text-xs text-muted-foreground">
          {row.original.start_at
            ? new Date(row.original.start_at).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : ""}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "description",
    header: "Deskripsi Event Order",
    cell: ({ row }) => (
      <div className="wrap-break-word whitespace-pre-line md:min-w-64">
        {descriptionText(row.original.description)}
      </div>
    ),
  },
  {
    accessorKey: "status_label",
    header: "Status",
    cell: ({ row }) => ( 
      <div className="flex lg:justify-center min-w-[180px]">
        <Badge
          variant={
            row.original.status === "completed"
              ? "success"
              : row.original.status === "waiting_department_approval"
                ? "warning"
                : "secondary"
          }
        >
          {row.original.status_label}
        </Badge>
      </div>
    ),
  },

  {
    accessorKey: "sales_order.payment_status",
    header: "Status Pembayaran",
    cell: ({ getValue }) => {
      const status = getValue();
      const { variant, label } =
        status === "partially_paid"
          ? { variant: "amber" as const, label: "Dibayar Sebagian" }
          : status === "paid"
            ? { variant: "success" as const, label: "Lunas" }
            : { variant: "muted" as const, label: formatDetail(status) };

      return (
        <div className="flex whitespace-nowrap capitalize lg:justify-center">
          <Badge variant={variant}>{label}</Badge>
        </div>
      );
    },
  },
  detailColumn("sales_order.subtotal", "Subtotal Sales Order"),
  detailColumn("sales_order.discount_amount", "Diskon Sales Order"),
  detailColumn("sales_order.total_amount", "Total Sales Order"),
  detailColumn("sales_order.paid_amount", "Jumlah Terbayar"),
  detailColumn("sales_order.deposit_amount", "Deposit"),
  {
    accessorKey: "is_refund",
    header: "Refund",
    cell: ({ row }) => {
      const order = row.original;
      if (!order.is_refund) return "-";

      const details = [
        ["Nominal", formatRupiah(order.refund_amount)],
        ["Bank", formatDetail(order.refund_bank_name)],
        ["Cabang bank", formatDetail(order.refund_bank_branch)],
        ["Nomor rekening", formatDetail(order.refund_account_number)],
        ["Pemilik rekening", formatDetail(order.refund_account_name)],
        ["Telepon", formatDetail(order.refund_account_phone)],
      ];

      return (
        <dl className="grid min-w-56 grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-break-word">{value}</dd>
            </div>
          ))}
        </dl>
      );
    },
  },
  detailColumn("ticket_print_date", "Tanggal Cetak Tiket"),
  detailColumn("sales_order.created_tickets_count", "Tiket Dibuat"),
  detailColumn("sales_order.uncreated_tickets_count", "Tiket Belum Dibuat"),
  detailColumn("sales_order.total_ticket_count", "Total Tiket"),
  detailColumn("sales_order.access_tour_leader", "Akses Tour Leader"),
  detailColumn("sales_order.ticket_printed_count", "Tiket Dicetak"),
  detailColumn("sales_order.ticket_used_count", "Tiket Digunakan"),
  detailColumn(
    "sales_order.ticket_rescheduled_count",
    "Tiket Dijadwalkan Ulang",
  ),
  detailColumn(
    "sales_order.ticket_rescheduled_printed_count",
    "Tiket Jadwal Ulang Dicetak",
  ),
  detailColumn("sales_order.ticket_addition_total", "Total Tiket Tambahan"),
  {
    accessorKey: "shopping_voucher",
    header: "Voucher Belanja",
    cell: ({ row }) => {
      return (
        <p className="font-mono text-md font-semibold">
          {renderVoucherItems(row.original.shopping_voucher, true)}
        </p>
      );
    },
  },
  detailColumn("voucher_tour_leader", "Voucher Tour Leader"),
  {
    accessorKey: "meal_voucher",
    header: "Voucher Makan",
    cell: ({ row }) => {
      return (
        <p className="font-mono text-md font-semibold">
          {renderVoucherItems(row.original.meal_voucher)}
        </p>
      );
    },
  },
  {
    accessorKey: "attachments",
    header: "Lampiran",
    cell: ({ row }) => (
      <AttachmentPreviewCell
        attachments={(row.original.attachments ?? []).flatMap((attachment, index) => {
          const url = (typeof attachment === "string" ? attachment : attachment?.url)?.trim();
          if (!url) return [];

          const fileName = url.split(/[?#]/)[0].split("/").pop();
          return [{
            url,
            name: (typeof attachment === "object" && attachment?.name) ||
              fileName || `Lampiran ${index + 1}`,
            mimeType: typeof attachment === "object" ? attachment?.mime_type : undefined,
          }];
        })}
      />
    ),
  },
];

export function getEventOrderColumns(
  departmentId: string | null,
): EventOrderColumn[] {
  if (departmentId === "DP008") return columns;

  const allowedColumns =
    (departmentId ? departmentColumns.get(departmentId) : undefined) ??
    defaultColumnSet;

  return columns.filter(
    (column) =>
      "accessorKey" in column &&
      typeof column.accessorKey === "string" &&
      allowedColumns.has(column.accessorKey),
  );
}
