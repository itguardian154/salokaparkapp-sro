import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import type { PaymentMethodRecord } from "@/features/konfigurasi/metode/types/payment-method";
import {
  formatRupiah,
  formatRupiahInput,
  formatTanggal,
  parseRupiahInput,
} from "@/lib/utils";
import {
  Loader2,
  Plus,
  TicketPlus,
  Trash2,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { ReservasiItem } from "../../types/reservasi";
import { previewTicketAddition } from "../service/ticket-additions-service";
import { getTicketErrorMessage, getTicketResponseErrorMessage } from "../utils/ticket-error";
import type {
  CreateTicketAdditionPayload,
  TicketAdditionPayment,
  TicketAdditionPreview,
  TicketAdditionPreviewData,
} from "../types/ticket-additions";

type TambahTiketOtsModalProps = {
  salesOrderId: number;
  paymentMethods: PaymentMethodRecord[];
  paymentMethodsLoading?: boolean;
  paymentMethodsError?: string | null;
  onReloadPaymentMethods: () => void;
  product?: ReservasiItem;
  showPrice: boolean;
  preview?: TicketAdditionPreview;
  previewing: boolean;
  submitting: boolean;
  onClose: () => void;
  onBack: () => void;
  onPreview: (
    payload: CreateTicketAdditionPayload,
  ) => Promise<void>;
  onConfirm: () => void;
};

const emptyPayment = {
  methodId: "",
  amount: null as string | null,
};

const paymentStatusLabels = {
  partially_paid: "Parsial",
  paid: "Lunas",
};

function paymentMethodLabel(method: PaymentMethodRecord) {
  return method.account_number
    ? `${method.name} · ${method.account_number}`
    : method.name;
}

function PreviewTiketOts({
  preview,
  product,
  showPrice,
  paymentMethods,
}: {
  paymentMethods: PaymentMethodRecord[];
  preview: TicketAdditionPreview;
  product?: ReservasiItem;
  showPrice: boolean;
}) {
  const { payments, quantity } = preview.payload;
  const { data } = preview;

  const unitPrice =
    data?.unit_price ?? product?.unit_price;

  const paymentStatus =
    data?.payment_status &&
    paymentStatusLabels[data.payment_status];

  const fields = [
    ...(product
      ? [["Produk Tiket", product.product_name]]
      : []),

    [
      "Jumlah Tiket",
      (data?.quantity ?? quantity).toLocaleString("id-ID"),
    ],

    ...(showPrice && unitPrice != null
      ? [["Harga Satuan", formatRupiah(unitPrice)]]
      : []),

    ...(showPrice && data?.total_amount != null
      ? [
          [
            "Total Harga Tiket OTS",
            formatRupiah(data.total_amount),
          ],
        ]
      : []),

    ...(data?.paid_amount != null
      ? [["Total Dibayar", formatRupiah(data.paid_amount)]]
      : []),

    ...(showPrice && data?.remaining_amount != null
      ? [
          [
            "Sisa Tagihan",
            formatRupiah(data.remaining_amount),
          ],
        ]
      : []),

    ...(paymentStatus
      ? [["Status Pembayaran", paymentStatus]]
      : []),
  ];

  return (
    <div className="rounded-xl border bg-background">
      <dl className="grid gap-4 p-4 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">
              {label}
            </dt>

            <dd className="wrap-break-word text-sm font-semibold">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <ol className="divide-y border-t px-4">
        {payments.map((payment, index) => {
          const method = paymentMethods.find(
            ({ id }) => id === payment.payment_method_id,
          );

          return (
            <li
              key={index}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <p className="font-semibold">
                {method
                  ? paymentMethodLabel(method)
                  : payment.payment_method}
              </p>

              <p className="font-semibold tabular-nums">
                {formatRupiah(payment.amount)}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function TambahTiketOtsModal({
  salesOrderId,
  paymentMethods,
  paymentMethodsLoading = false,
  paymentMethodsError = null,
  onReloadPaymentMethods,
  product,
  showPrice,
  preview,
  previewing,
  submitting,
  onClose,
  onBack,
  onPreview,
  onConfirm,
}: TambahTiketOtsModalProps) {
  const formId = useId();

  const [quantity, setQuantity] = useState("1");

  const [payments, setPayments] = useState([
    { ...emptyPayment, id: 0 },
  ]);

  const [pricePreview, setPricePreview] = useState<{
    salesOrderId: number;
    quantity: number;
    data?: TicketAdditionPreviewData;
  }>();

  const nextPaymentId = useRef(1);

  const busy = previewing || submitting;

  const ticketCount = Number(quantity);

  const validTicketCount =
    Number.isSafeInteger(ticketCount) && ticketCount > 0;

  const requestPrice = validTicketCount;

  // POST preview harga ketika jumlah tiket berubah.
  useEffect(() => {
    if (!requestPrice) return;

    const controller = new AbortController();

    async function loadPrice() {
      let data: TicketAdditionPreviewData | undefined;

      try {
        const response = await previewTicketAddition(
          salesOrderId,
          {
            quantity: ticketCount,
            payments: [],
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (
          response?.success === false ||
          !response?.data
        ) {
          throw new Error(
            getTicketResponseErrorMessage(response, "Gagal memuat nominal pembayaran tiket."),
          );
        }

        const totalAmount = Number(
          response.data.total_amount ?? NaN,
        );

        if (
          !Number.isFinite(totalAmount) ||
          totalAmount < 0
        ) {
          throw new Error(
            "Nominal pembayaran dari server tidak valid.",
          );
        }

        data = response.data;
      } catch (error) {
        if (controller.signal.aborted) return;

        toast.add({
          title: "Gagal memuat nominal tiket",
          description: getTicketErrorMessage(error, "Silakan coba kembali."),
          type: "error",
        });
      }

      if (!controller.signal.aborted) {
        setPricePreview({
          salesOrderId,
          quantity: ticketCount,
          data,
        });
      }
    }

    // Debounce agar API tidak dipanggil
    // berulang kali ketika mengetik jumlah tiket.
    const timeout = setTimeout(() => {
      void loadPrice();
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [requestPrice, salesOrderId, ticketCount]);

  const currentPrice =
    pricePreview?.salesOrderId === salesOrderId &&
    pricePreview.quantity === ticketCount
      ? pricePreview
      : undefined;

  const priceLoading =
    requestPrice && !currentPrice;

  const previewTotal = Number(
    currentPrice?.data?.total_amount ?? NaN,
  );

  const previewUnitPrice = Number(
    currentPrice?.data?.unit_price ?? NaN,
  );

  const hasPreviewTotal =
    Number.isFinite(previewTotal) && previewTotal >= 0;

  const hasPreviewUnitPrice =
    Number.isFinite(previewUnitPrice) &&
    previewUnitPrice >= 0;

  const unitPrice = hasPreviewUnitPrice
    ? previewUnitPrice
    : product?.unit_price;

  // Total hanya menggunakan hasil POST preview.
  const total =
    validTicketCount && hasPreviewTotal
      ? previewTotal
      : undefined;

  const priceError =
    requestPrice &&
    !priceLoading &&
    total === undefined;

  // Total nominal yang sudah diinput secara manual.
  const enteredTotal = payments.reduce(
    (sum, payment) =>
      sum + Number(payment.amount ?? 0),
    0,
  );

  // Nominal otomatis mengikuti total dari API.
  const autoAmount =
    total === undefined
      ? ""
      : String(
          Number(
            Math.max(0, total - enteredTotal).toFixed(2),
          ),
        );

  const methodsUnavailable =
    paymentMethodsLoading ||
    Boolean(paymentMethodsError) ||
    paymentMethods.length === 0;

  const actionLabel = previewing
    ? "Memuat preview..."
    : submitting
      ? "Menambahkan tiket..."
      : preview
        ? "Konfirmasi Tambah Tiket"
        : "Lihat Preview";

  function handleClose() {
    if (!busy) onClose();
  }

  function handleQuantityChange(value: string) {
    setQuantity(value);
    setPricePreview(undefined);

    // Kembalikan pembayaran pertama menjadi otomatis.
    setPayments((rows) =>
      rows.map((row, index) =>
        index === 0
          ? { ...row, amount: null }
          : row,
      ),
    );
  }

  function addPayment() {
    const id = nextPaymentId.current++;

    setPayments((rows) => [
      ...rows,
      {
        ...emptyPayment,
        id,
        amount: "",
      },
    ]);
  }

  function updatePayment(
    id: number,
    values: Partial<typeof emptyPayment>,
  ) {
    setPayments((rows) =>
      rows.map((row) =>
        row.id === id
          ? { ...row, ...values }
          : row,
      ),
    );
  }

  function removePayment(id: number) {
    setPayments((rows) => {
      if (rows.length <= 1) return rows;

      const remainingRows = rows.filter(
        (row) => row.id !== id,
      );

      // Pastikan nominal otomatis tetap tersedia
      // apabila pembayaran pertama dihapus.
      if (rows[0]?.id === id) {
        return remainingRows.map((row, index) =>
          index === 0
            ? { ...row, amount: null }
            : row,
        );
      }

      return remainingRows;
    });
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (busy || preview || priceLoading) return;

    if (!validTicketCount) {
      toast.add({
        title:
          "Jumlah tiket harus berupa bilangan bulat lebih dari 0.",
        type: "error",
      });

      return;
    }

    if (priceError) {
      toast.add({
        title: "Nominal tiket belum tersedia.",
        description:
          "Silakan ubah jumlah tiket untuk memuat ulang nominal.",
        type: "error",
      });

      return;
    }

    if (methodsUnavailable) {
      toast.add({
        title: "Metode pembayaran belum tersedia.",
        type: "error",
      });

      return;
    }

    const paymentDate = formatTanggal(
      new Date(),
      "YYYY-MM-DD",
    );

    const paymentRows: TicketAdditionPayment[] = [];

    for (const [index, payment] of payments.entries()) {
      const method = paymentMethods.find(
        ({ id }) => String(id) === payment.methodId,
      );

      const amount = Number(
        payment.amount ?? autoAmount,
      );

      if (
        !method ||
        !Number.isFinite(amount) ||
        amount <= 0
      ) {
        toast.add({
          title: `Lengkapi pembayaran ${index + 1}.`,
          description:
            "Pilih metode dan isi nominal lebih dari Rp0.",
          type: "error",
        });

        return;
      }

      paymentRows.push({
        payment_date: paymentDate,
        payment_method_id: method.id,
        payment_method:
          method.type?.trim() || method.name,
        amount,
      });
    }

    void onPreview({
      quantity: ticketCount,
      payments: paymentRows,
    });
  }

  return (
    <AppModal
      open
      onClose={handleClose}
      title={
        preview
          ? "Preview Penambahan Tiket OTS"
          : "Tambah Tiket OTS"
      }
      icon={
        <TicketPlus
          size={18}
          aria-hidden="true"
        />
      }
      className="sm:max-w-2xl"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant={
              preview ? "outline" : "destructive"
            }
            onClick={preview ? onBack : handleClose}
            disabled={busy}
          >
            {preview ? "Kembali" : "Batal"}
          </Button>

          <Button
            type={preview ? "button" : "submit"}
            form={preview ? undefined : formId}
            onClick={preview ? onConfirm : undefined}
            variant="primer"
            className="gap-2"
            disabled={
              busy ||
              (!preview &&
                (methodsUnavailable || priceLoading))
            }
          >
            {busy ? (
              <Loader2
                size={16}
                aria-hidden="true"
                className="animate-spin"
              />
            ) : (
              <TicketPlus
                size={16}
                aria-hidden="true"
              />
            )}

            {actionLabel}
          </Button>
        </div>
      }
    >
      {preview ? (
        <PreviewTiketOts
          preview={preview}
          product={product}
          showPrice={showPrice}
          paymentMethods={paymentMethods}
        />
      ) : (
        <form
          id={formId}
          className="space-y-4 rounded-xl border bg-background p-4"
          aria-busy={busy}
          noValidate
          onSubmit={handleSubmit}
        >
          {/* Informasi Produk */}
          {product && (
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">
                  Produk Tiket
                </dt>

                <dd className="wrap-break-word font-semibold">
                  {product.product_name}
                </dd>
              </div>

              {showPrice && unitPrice != null && (
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Harga Satuan
                  </dt>

                  <dd className="font-medium tabular-nums">
                    {formatRupiah(unitPrice)}
                  </dd>
                </div>
              )}
            </dl>
          )}

          {/* Jumlah Tiket */}
          <Field>
            <FieldLabel htmlFor={`${formId}-quantity`}>
              Jumlah Tiket
            </FieldLabel>

            <Input
              id={`${formId}-quantity`}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={quantity}
              disabled={busy}
              onChange={(event) =>
                handleQuantityChange(event.target.value)
              }
            />
          </Field>

          {/* Pembayaran */}
          <fieldset
            className="min-w-0 space-y-4"
            disabled={busy}
          >
            <legend className="sr-only">
              Pembayaran
            </legend>

            {paymentMethodsLoading ? (
              <p
                role="status"
                className="text-sm text-muted-foreground"
              >
                Memuat metode pembayaran...
              </p>
            ) : methodsUnavailable ? (
              <div className="flex flex-wrap items-center gap-2">
                {paymentMethodsError ? (
                  <p
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {paymentMethodsError}
                  </p>
                ) : (
                  <p
                    role="status"
                    className="text-sm text-muted-foreground"
                  >
                    Belum ada metode pembayaran aktif.
                  </p>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onReloadPaymentMethods}
                >
                  Muat Ulang
                </Button>
              </div>
            ) : null}

            {/* Header Pembayaran */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                Pembayaran
              </span>

              <Button
                type="button"
                variant="success"
                size="sm"
                className="gap-2"
                aria-label="Tambah baris pembayaran"
                onClick={addPayment}
                disabled={busy || methodsUnavailable}
              >
                <Plus
                  size={16}
                  aria-hidden="true"
                />

                Tambah
              </Button>
            </div>

            {/* List Pembayaran */}
            <div className="space-y-2">
              <div
                aria-hidden="true"
                className="grid grid-cols-[2fr_3fr] text-sm font-medium"
              >
                <span className="px-2.5">
                  Metode Pembayaran
                </span>

                <span className="px-2.5">
                  Nominal
                </span>
              </div>

              {payments.map((payment, index) => {
                const paymentId =
                  `${formId}-payment-${payment.id}`;

                const method = paymentMethods.find(
                  ({ id }) =>
                    String(id) === payment.methodId,
                );

                const isAutoAmount =
                  payment.amount === null;

                return (
                  <InputGroup
                    key={payment.id}
                    aria-label={`Pembayaran ${index + 1}`}
                    className="h-11 bg-background focus-within:border-primer-40"
                  >
                    {/* Metode Pembayaran */}
                    <FieldLabel
                      htmlFor={`${paymentId}-method`}
                      className="sr-only"
                    >
                      Metode Pembayaran
                    </FieldLabel>

                    <Select
                      value={payment.methodId || null}
                      onValueChange={(methodId) =>
                        updatePayment(payment.id, {
                          methodId: methodId ?? "",
                        })
                      }
                      disabled={
                        busy || methodsUnavailable
                      }
                      required
                    >
                      <SelectTrigger
                        id={`${paymentId}-method`}
                        className="h-full w-2/5 shrink-0 rounded-none rounded-s-lg border-0 border-e border-input bg-transparent px-2.5 focus:ring-0 focus-visible:bg-muted dark:bg-transparent"
                      >
                        <SelectValue
                          className="block min-w-0 truncate"
                          placeholder={
                            paymentMethodsLoading
                              ? "Memuat..."
                              : "Metode"
                          }
                        >
                          {method &&
                            paymentMethodLabel(method)}
                        </SelectValue>
                      </SelectTrigger>

                      <SelectContent
                        alignItemWithTrigger={false}
                      >
                        {paymentMethods.map((option) => (
                          <SelectItem
                            key={option.id}
                            value={String(option.id)}
                          >
                            {paymentMethodLabel(option)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* Nominal Pembayaran */}
                    <FieldLabel
                      htmlFor={`${paymentId}-amount`}
                      className="sr-only"
                    >
                      Nominal Pembayaran
                    </FieldLabel>

                    <InputGroupInput
                      id={`${paymentId}-amount`}
                      className="h-full min-w-0 px-2.5 text-right tabular-nums focus:ring-0"
                      inputMode="decimal"
                      value={
                        priceLoading && isAutoAmount
                          ? ""
                          : formatRupiahInput(
                              payment.amount ?? autoAmount,
                            )
                      }
                      disabled={busy || priceLoading}
                      onChange={(event) => {
                        const amount = parseRupiahInput(
                          event.target.value,
                        );

                        if (amount !== null) {
                          updatePayment(payment.id, {
                            amount,
                          });
                        }
                      }}
                      placeholder={
                        priceLoading && isAutoAmount
                          ? "Memuat nominal..."
                          : "Rp 0"
                      }
                      required
                    />

                    {/* Loading Nominal */}
                    {priceLoading && isAutoAmount && (
                      <InputGroupAddon
                        align="inline-end"
                        className="shrink-0"
                      >
                        <Loader2
                          size={16}
                          className="animate-spin text-muted-foreground"
                          aria-hidden="true"
                        />
                      </InputGroupAddon>
                    )}

                    {/* Hapus Pembayaran */}
                    {payments.length > 1 && (
                      <InputGroupAddon
                        align="inline-end"
                        className="shrink-0"
                      >
                        <InputGroupButton
                          type="button"
                          size="icon-sm"
                          className="hover:text-destructive"
                          aria-label={`Hapus pembayaran ${index + 1}`}
                          onClick={() =>
                            removePayment(payment.id)
                          }
                        >
                          <Trash2
                            size={16}
                            aria-hidden="true"
                          />
                        </InputGroupButton>
                      </InputGroupAddon>
                    )}
                  </InputGroup>
                );
              })}
            </div>
          </fieldset>
        </form>
      )}
    </AppModal>
  );
}
