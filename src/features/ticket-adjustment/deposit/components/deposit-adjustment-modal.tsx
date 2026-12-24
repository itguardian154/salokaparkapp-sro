import AppModal from "@/components/base-modal";
import DateRangePicker from "@/components/date-range-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from "@/lib/utils";
import {
  Loader2,
  Plus,
  Ticket,
  Trash2,
  CalendarX,
  TicketCheck,
  // Wallet,
  // Receipt,
  StickyNote,
  CheckCircle2,
  // AlertCircle,
  CalendarDays,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  createDepositAdjustment,
  getDepositAdjustmentProducts,
} from "../service/deposit-service";
import {
  depositAdjustmentTypeLabels,
  depositVoucherTypeLabels,
  type CreateDepositAdjustmentPayload,
  type DepositAdjustmentProduct,
  type DepositAdjustmentType,
  type DepositRecord,
  type DepositVoucherDetail,
} from "../types/deposit";

type VoucherDraft = {
  id: number;
  unitAmount: string;
  quantity: string;
};

type DepositAdjustmentModalProps = {
  deposit: DepositRecord;
  onClose: () => void;
  onSaved: () => void;
};

const adjustmentTypes = Object.keys(
  depositAdjustmentTypeLabels,
) as DepositAdjustmentType[];

const adjustmentTypeConfig = {
  VOUCHER_CONVERSION: {
    icon: Ticket,
    description: "Ubah saldo deposit menjadi voucher makanan.",
  },
  DEPOSIT_EXPIRED: {
    icon: CalendarX,
    description: "Gunakan seluruh saldo deposit yang tersedia.",
  },
  INDIVIDUAL_TICKET_PURCHASE: {
    icon: TicketCheck,
    description: "Gunakan saldo untuk membeli tiket satuan.",
  },
} satisfies Record<
  DepositAdjustmentType,
  {
    icon: typeof Ticket;
    description: string;
  }
>;

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

function formatDateForApi(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function calculateAdjustmentAmount(
  rows: Pick<VoucherDraft, "unitAmount" | "quantity">[],
) {
  const decimalPlaces = rows.reduce(
    (max, row) =>
      Math.max(max, row.unitAmount.split(".")[1]?.length ?? 0),
    0,
  );

  // Sum scaled decimal values before converting to the API's numeric amount.
  const total = rows.reduce((sum, row) => {
    const quantity = Number(row.quantity);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) return sum;

    const [whole, fraction = ""] = row.unitAmount.split(".");
    const unitAmount = BigInt(
      (whole || "0") + fraction.padEnd(decimalPlaces, "0"),
    );

    return sum + unitAmount * BigInt(quantity);
  }, 0n);

  const digits = total.toString().padStart(decimalPlaces + 1, "0");

  return Number(
    decimalPlaces
      ? `${digits.slice(0, -decimalPlaces)}.${digits.slice(-decimalPlaces)}`
      : digits,
  );
}

export default function DepositAdjustmentModal({
  deposit,
  onClose,
  onSaved,
}: DepositAdjustmentModalProps) {
  const formId = useId();
  const nextId = useRef(1);
  const submitLock = useRef(false);

  const [adjustmentType, setAdjustmentType] =
    useState<DepositAdjustmentType>("VOUCHER_CONVERSION");

  const [rows, setRows] = useState<VoucherDraft[]>([
    { id: 0, unitAmount: "", quantity: "1" },
  ]);

  const [ticketProductId, setTicketProductId] =
    useState<number | null>(null);

  const [ticketQuantity, setTicketQuantity] = useState("1");

  const [ticketProducts, setTicketProducts] = useState<{
    data: DepositAdjustmentProduct[];
    error?: string;
  } | null>(null);

  const [productsRetry, setProductsRetry] = useState(0);

  const [transactionDate, setTransactionDate] = useState<
    Date | undefined
  >(undefined);

  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const isVoucher = adjustmentType === "VOUCHER_CONVERSION";

  const isTicketPurchase =
    adjustmentType === "INDIVIDUAL_TICKET_PURCHASE";

  useEffect(() => {
    if (!isTicketPurchase) return;

    const controller = new AbortController();

    void getDepositAdjustmentProducts(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setTicketProducts({ data });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setTicketProducts({
            data: [],
            error: getApiErrorMessage(
              error,
              "Gagal memuat produk tiket.",
            ),
          });
        }
      });

    return () => controller.abort();
  }, [isTicketPurchase, productsRetry]);

  const details: DepositVoucherDetail[] = rows.map((row) => ({
    voucher_type: "FOOD",
    unit_amount: Number(row.unitAmount),
    quantity: Number(row.quantity),
  }));

  const voucherCount = details.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const ticketCount = Number(ticketQuantity);

  const ticketProduct = ticketProducts?.data.find(
    (product) => product.id === ticketProductId,
  );

  const ticketPrice =
    ticketProduct && /^\d+(?:\.\d+)?$/.test(ticketProduct.price)
      ? ticketProduct.price
      : "";

  const balance = Number(deposit.balance);

  const amount = isVoucher
    ? calculateAdjustmentAmount(rows)
    : isTicketPurchase
      ? calculateAdjustmentAmount([
          {
            unitAmount: ticketPrice,
            quantity: ticketQuantity,
          },
        ])
      : balance;

  const validDetails =
    details.length > 0 &&
    details.every(
      (item) =>
        Number.isFinite(item.unit_amount) &&
        item.unit_amount > 0 &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0,
    );

  const exceedsBalance =
    Number.isFinite(balance) && amount > balance;

  const validSelection = isVoucher
    ? validDetails && Number.isSafeInteger(voucherCount)
    : !isTicketPurchase ||
      (Boolean(ticketProduct) &&
        Number.isSafeInteger(ticketCount) &&
        ticketCount > 0);

  const canSubmit =
    !submitting &&
    validSelection &&
    Number.isFinite(amount) &&
    Number.isFinite(balance) &&
    amount > 0 &&
    !exceedsBalance;

  function updateRow(
    id: number,
    changes: Partial<Omit<VoucherDraft, "id">>,
  ) {
    setRows((current) =>
      current.map((row) =>
        row.id === id ? { ...row, ...changes } : row,
      ),
    );
  }

  function close() {
    if (!submitLock.current) onClose();
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!canSubmit || submitLock.current) return;

    const fields = {
      deposit_id: deposit.id,
      amount,
      transaction_date: transactionDate
        ? formatDateForApi(transactionDate)
        : null,
      notes: notes.trim() || null,
    };

    let payload: CreateDepositAdjustmentPayload;

    switch (adjustmentType) {
      case "VOUCHER_CONVERSION":
        payload = {
          ...fields,
          type: adjustmentType,
          quantity: voucherCount,
          details,
        };
        break;

      case "DEPOSIT_EXPIRED":
        payload = {
          ...fields,
          type: adjustmentType,
        };
        break;

      case "INDIVIDUAL_TICKET_PURCHASE":
        if (!ticketProduct) return;

        payload = {
          ...fields,
          type: adjustmentType,
          product_id: ticketProduct.id,
          quantity: ticketCount,
        };
        break;
    }

    submitLock.current = true;
    setSubmitting(true);
    setError(undefined);

    try {
      await createDepositAdjustment(payload);
    } catch (error) {
      setError(
        getApiErrorMessage(
          error,
          "Gagal mengajukan penyesuaian deposit.",
        ),
      );
      return;
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }

    toast.add({
      title: "Penyesuaian deposit berhasil diajukan.",
      type: "success",
    });

    onSaved();
  }

  return (
    <AppModal
      open
      onClose={close}
      title="Gunakan Deposit"
      icon={<Ticket size={18} aria-hidden="true" />}
      className="max-w-2xl"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={close}
            disabled={submitting}
          >
            Batal
          </Button>

          <Button
            type="submit"
            form={formId}
            variant="success"
            disabled={!canSubmit}
          >
            {submitting && (
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}
            {submitting ? "Memproses..." : "Ajukan Penggunaan"}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4"
      >
        <dl className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div>
            <dt className="text-xs text-muted-foreground">
              Nomor Deposit
            </dt>
            <dd className="text-sm font-semibold">
              {deposit.deposit_number}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">
              Saldo Deposit
            </dt>
            <dd className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatRupiah(deposit.balance)}
            </dd>
          </div>
        </dl>

        <fieldset
          disabled={submitting}
          className="min-w-0 space-y-4"
        >
          <fieldset className="min-w-0 space-y-2">
            <legend className="text-sm font-medium">
              Jenis Penggunaan
              <RequiredMark />
            </legend>

            <div className="grid gap-2 sm:grid-cols-3">
              {adjustmentTypes.map((type) => {
                const config = adjustmentTypeConfig[type];
                const Icon = config.icon;
                const selected = adjustmentType === type;

                return (
                  <button
                    key={type}
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setAdjustmentType(type);
                      setTicketProducts(null);
                      setError(undefined);
                    }}
                    aria-pressed={selected}
                    className={`
                      group flex min-h-32 flex-col items-start
                      rounded-xl border p-3 text-left transition-all
                      hover:border-emerald-500 hover:bg-emerald-50/50
                      dark:hover:bg-emerald-950/20
                      disabled:cursor-not-allowed disabled:opacity-60
                      ${
                        selected
                          ? "border-emerald-600 bg-emerald-50 shadow-sm ring-1 ring-emerald-600 dark:bg-emerald-950/30"
                          : "border-border bg-background"
                      }
                    `}
                  >
                    <div className="mb-3 flex w-full items-center justify-between">
                      <div
                        className={`
                          flex size-10 items-center justify-center
                          rounded-lg transition-colors
                          ${
                            selected
                              ? "bg-emerald-600 text-white"
                              : "bg-muted text-muted-foreground group-hover:bg-emerald-100 group-hover:text-emerald-700"
                          }
                        `}
                      >
                        <Icon className="size-5" />
                      </div>

                      {selected && (
                        <CheckCircle2 className="size-5 text-emerald-600" />
                      )}
                    </div>

                    <span className="text-sm font-semibold leading-tight">
                      {depositAdjustmentTypeLabels[type]}
                    </span>

                    <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {config.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel>
                <CalendarDays className="size-4 text-muted-foreground" />
                Tanggal Transaksi
              </FieldLabel>

              <DateRangePicker
                mode="single"
                value={transactionDate}
                onChange={(date) => setTransactionDate(date)}
              />
            </Field>
          </div>

          <fieldset
            hidden={!isVoucher}
            disabled={!isVoucher}
            className="min-w-0 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Rincian Voucher
              </h3>

              <Button
                type="button"
                variant="success"
                size="lg"
                onClick={() => {
                  const id = nextId.current++;

                  setRows((current) => [
                    ...current,
                    {
                      id,
                      unitAmount: "",
                      quantity: "1",
                    },
                  ]);
                }}
              >
                <Plus aria-hidden="true" />
                Tambah Voucher
              </Button>
            </div>

            {rows.map((row) => (
              <div
                key={row.id}
                className="space-y-3 rounded-xl border bg-background p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {depositVoucherTypeLabels.FOOD}
                  </span>

                  {rows.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Hapus rincian voucher"
                      className="text-destructive"
                      onClick={() =>
                        setRows((current) =>
                          current.filter(
                            (item) => item.id !== row.id,
                          ),
                        )
                      }
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor={`${formId}-unit-${row.id}`}>
                      Nominal Satuan
                      <RequiredMark />
                    </FieldLabel>

                    <Input
                      id={`${formId}-unit-${row.id}`}
                      type="text"
                      inputMode="decimal"
                      placeholder="Rp 0"
                      required
                      value={formatRupiahInput(row.unitAmount)}
                      onChange={(event) => {
                        const unitAmount = parseRupiahInput(
                          event.currentTarget.value,
                        );

                        if (unitAmount !== null) {
                          updateRow(row.id, { unitAmount });
                        }
                      }}
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor={`${formId}-quantity-${row.id}`}>
                      Jumlah Voucher
                      <RequiredMark />
                    </FieldLabel>

                    <Input
                      id={`${formId}-quantity-${row.id}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      required
                      value={row.quantity}
                      onChange={(event) =>
                        updateRow(row.id, {
                          quantity: event.currentTarget.value,
                        })
                      }
                    />
                  </Field>
                </div>

                <p className="text-right text-xs text-muted-foreground">
                  Subtotal{" "}
                  <span className="font-semibold text-foreground">
                    {formatRupiah(
                      calculateAdjustmentAmount([row]),
                    )}
                  </span>
                </p>
              </div>
            ))}
          </fieldset>

          {isTicketPurchase && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor={`${formId}-product`}>
                    Produk Tiket
                    <RequiredMark />
                  </FieldLabel>

                  <Select<number>
                    value={ticketProduct?.id ?? null}
                    onValueChange={setTicketProductId}
                    disabled={!ticketProducts?.data.length}
                  >
                    <SelectTrigger id={`${formId}-product`}>
                      <SelectValue
                        placeholder={
                          ticketProducts
                            ? "Pilih produk tiket"
                            : "Memuat produk tiket..."
                        }
                      >
                        {ticketProduct?.name}
                      </SelectValue>
                    </SelectTrigger>

                    <SelectContent
                      align="start"
                      alignItemWithTrigger={false}
                    >
                      {ticketProducts?.data.map((product) => (
                        <SelectItem
                          key={product.id}
                          value={product.id}
                        >
                          {product.name} ·{" "}
                          {formatRupiah(product.price)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {ticketProduct && (
                    <p className="text-xs text-muted-foreground">
                      Harga per tiket{" "}
                      {formatRupiah(ticketProduct.price)}
                    </p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor={`${formId}-ticket-quantity`}>
                    Jumlah Tiket
                    <RequiredMark />
                  </FieldLabel>

                  <Input
                    id={`${formId}-ticket-quantity`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    required
                    value={ticketQuantity}
                    onChange={(event) =>
                      setTicketQuantity(event.currentTarget.value)
                    }
                  />
                </Field>
              </div>

              {ticketProducts?.error ? (
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {ticketProducts.error}
                  </p>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTicketProducts(null);
                      setProductsRetry((value) => value + 1);
                    }}
                  >
                    Coba Lagi
                  </Button>
                </div>
              ) : (
                ticketProducts?.data.length === 0 && (
                  <p
                    role="status"
                    className="text-sm text-muted-foreground"
                  >
                    Produk tiket tidak tersedia.
                  </p>
                )
              )}
            </div>
          )}

          {adjustmentType === "DEPOSIT_EXPIRED" && (
            <p className="rounded-xl border bg-muted/30 p-3 text-sm">
              Pengajuan ini menggunakan seluruh saldo deposit.
            </p>
          )}

          <Field>
            <FieldLabel htmlFor={`${formId}-notes`}>
              <StickyNote className="size-4 text-muted-foreground" />
              Catatan
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                (Opsional)
              </span>
            </FieldLabel>

            <Textarea
              id={`${formId}-notes`}
              value={notes}
              onChange={(event) =>
                setNotes(event.currentTarget.value)
              }
              placeholder="Tambahkan catatan jika diperlukan..."
              rows={3}
              className="resize-none"
            />
          </Field>
        </fieldset>

        <dl className="space-y-2 rounded-xl border bg-muted/30 p-4 text-sm">
          {isVoucher && (
            <div className="flex justify-between gap-3 border-b pb-2">
              <dt>Total Voucher</dt>
              <dd className="font-medium tabular-nums">
                {formatRupiah(voucherCount, false)}
              </dd>
            </div>
          )}

          <div className="flex justify-between gap-3 font-semibold">
            <dt>Total Penggunaan</dt>
            <dd className="tabular-nums">
              {formatRupiah(amount)}
            </dd>
          </div>
        </dl>

        {exceedsBalance && (
          <p
            role="alert"
            className="text-sm text-destructive"
          >
            Total penggunaan melebihi saldo deposit.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
    </AppModal>
  );
}