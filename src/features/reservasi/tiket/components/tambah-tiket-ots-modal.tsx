import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { formatRupiah, formatRupiahInput, formatTanggal, parseRupiahInput } from "@/lib/utils";
import { Loader2, Plus, TicketPlus, Trash2 } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import type { ReservasiItem } from "../../types/reservasi";
import type { CreateTicketAdditionPayload, TicketAdditionPreview } from "../types/ticket-additions";

type TambahTiketOtsModalProps = {
  product?: ReservasiItem;
  showPrice: boolean;
  preview?: TicketAdditionPreview;
  previewing: boolean;
  submitting: boolean;
  onClose: () => void;
  onBack: () => void;
  onPreview: (payload: CreateTicketAdditionPayload) => Promise<void>;
  onConfirm: () => void;
};

const emptyPayment = { payment_method: "", amount: "" };
const paymentTypes = [
  { value: "bukti_bayar", label: "Bukti Bayar" },
  { value: "surat_keterangan", label: "Surat Keterangan" },
];
const paymentMethods = [
  { value: "cash", label: "Tunai" },
  { value: "transfer", label: "Transfer" },
  { value: "deposit", label: "Deposit" },
];
const paymentStatusLabels = {
  partially_paid: "Parsial",
  paid: "Lunas",
};

function PreviewTiketOts({ preview, product, showPrice }: {
  preview: TicketAdditionPreview;
  product?: ReservasiItem;
  showPrice: boolean;
}) {
  const { payments, quantity } = preview.payload;
  const [firstPayment] = payments;
  const { data } = preview;
  const unitPrice = data?.unit_price ?? product?.unit_price;
  const paymentStatus = data?.payment_status && paymentStatusLabels[data.payment_status];
  const fields = [
    ...(product ? [["Produk Tiket", product.product_name]] : []),
    ["Jumlah Tiket", (data?.quantity ?? quantity).toLocaleString("id-ID")],
    ...(firstPayment ? [
      ["Tanggal Pembayaran", formatTanggal(firstPayment.payment_date)],
      ["Tipe Pembayaran", paymentTypes.find(({ value }) => value === firstPayment.payment_type)?.label ?? firstPayment.payment_type],
    ] : []),
    ...(showPrice && unitPrice != null ? [["Harga Satuan", formatRupiah(unitPrice)]] : []),
    ...(showPrice && data?.total_amount != null ? [["Total Harga Tiket OTS", formatRupiah(data.total_amount)]] : []),
    ...(data?.paid_amount != null ? [["Total Dibayar", formatRupiah(data.paid_amount)]] : []),
    ...(showPrice && data?.remaining_amount != null ? [["Sisa Tagihan", formatRupiah(data.remaining_amount)]] : []),
    ...(paymentStatus ? [["Status Pembayaran", paymentStatus]] : []),
  ];

  return (
    <div className="rounded-xl border bg-background">
      <dl className="grid gap-4 p-4 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="wrap-break-word text-sm font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <ol className="divide-y border-t px-4">
        {payments.map((payment, index) => {
          const method = paymentMethods.find(({ value }) => value === payment.payment_method)?.label ?? payment.payment_method;
          return (
            <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <p className="font-semibold">{method}</p>
              <p className="font-semibold tabular-nums">{formatRupiah(payment.amount)}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function TambahTiketOtsModal({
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
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [payments, setPayments] = useState([{ ...emptyPayment, id: 0 }]);
  const nextPaymentId = useRef(1);
  const busy = previewing || submitting;
  const actionLabel = previewing ? "Memuat preview..." : submitting ? "Menambahkan tiket..."
    : preview ? "Konfirmasi Tambah Tiket" : "Lihat Preview";

  function handleClose() {
    if (!busy) onClose();
  }

  function addPayment() {
    const id = nextPaymentId.current++;
    setPayments((rows) => [...rows, { ...emptyPayment, id }]);
  }

  function updatePayment(id: number, values: Partial<typeof emptyPayment>) {
    setPayments((rows) => rows.map((row) => row.id === id ? { ...row, ...values } : row));
  }

  function removePayment(id: number) {
    setPayments((rows) => rows.length > 1 ? rows.filter((row) => row.id !== id) : rows);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || preview) return;

    const ticketCount = Number(quantity);
    if (!Number.isSafeInteger(ticketCount) || ticketCount <= 0) {
      toast.add({ title: "Jumlah tiket harus berupa bilangan bulat lebih dari 0.", type: "error" });
      return;
    }

    if (!paymentDate || !paymentType) {
      toast.add({ title: "Isi tanggal dan tipe pembayaran.", type: "error" });
      return;
    }

    const paymentRows = payments.map(({ payment_method, amount }) => ({
      payment_date: paymentDate,
      payment_type: paymentType,
      payment_method,
      amount: Number(amount),
    }));
    const invalidPayment = paymentRows.findIndex((payment) =>
      !payment.payment_method || !Number.isFinite(payment.amount) || payment.amount <= 0,
    );

    if (invalidPayment !== -1) {
      toast.add({
        title: `Lengkapi pembayaran ${invalidPayment + 1}.`,
        description: "Pilih metode dan isi nominal lebih dari Rp0.",
        type: "error",
      });
      return;
    }

    void onPreview({ quantity: ticketCount, payments: paymentRows });
  }

  return (
    <AppModal
      open
      onClose={handleClose}
      title={preview ? "Preview Penambahan Tiket OTS" : "Tambah Tiket OTS"}
      icon={<TicketPlus size={18} aria-hidden="true" />}
      className="sm:max-w-2xl"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={preview ? onBack : handleClose} disabled={busy}>
            {preview ? "Kembali" : "Batal"}
          </Button>
          <Button
            type={preview ? "button" : "submit"}
            form={preview ? undefined : formId}
            onClick={preview ? onConfirm : undefined}
            variant="primer"
            className="gap-2"
            disabled={busy}
          >
            {busy ? (
              <Loader2 size={16} aria-hidden="true" className="animate-spin" />
            ) : (
              <TicketPlus size={16} aria-hidden="true" />
            )}
            {actionLabel}
          </Button>
        </div>
      }
    >
      {preview ? (
        <PreviewTiketOts preview={preview} product={product} showPrice={showPrice} />
      ) : (
        <form id={formId} className="space-y-4 rounded-xl border bg-background p-4" aria-busy={busy} noValidate onSubmit={handleSubmit}>
          <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,12rem)]">
            {product && (
              <dl className="space-y-2 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Produk Tiket</dt>
                  <dd className="wrap-break-word font-semibold">{product.product_name}</dd>
                </div>
                {showPrice && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Harga Satuan</dt>
                    <dd className="font-medium tabular-nums">{formatRupiah(product.unit_price)}</dd>
                  </div>
                )}
              </dl>
            )}
            <Field>
              <FieldLabel htmlFor={`${formId}-quantity`}>Jumlah Tiket</FieldLabel>
              <Input
                id={`${formId}-quantity`}
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                required
                value={quantity}
                disabled={busy}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </Field>
          </div>
          <fieldset className="min-w-0 space-y-4" disabled={busy}>
            <legend className="mb-3 text-sm font-semibold">Pembayaran</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${formId}-payment-date`}>Tanggal Pembayaran</FieldLabel>
                <Input
                  id={`${formId}-payment-date`}
                  type="date"
                  value={paymentDate}
                  onChange={(event) => setPaymentDate(event.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${formId}-payment-type`}>Tipe Pembayaran</FieldLabel>
                <Select
                  value={paymentType || null}
                  onValueChange={(type) => setPaymentType(type ?? "")}
                  disabled={busy}
                  required
                >
                  <SelectTrigger id={`${formId}-payment-type`}>
                    <SelectValue placeholder="Pilih tipe pembayaran">
                      {paymentTypes.find(({ value }) => value === paymentType)?.label}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {paymentTypes.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="space-y-2">
              <div aria-hidden="true" className="grid grid-cols-[2fr_3fr] text-sm font-medium">
                <span className="px-2.5">Metode</span>
                <span className="px-2.5">Nominal</span>
              </div>
              {payments.map((payment, index) => {
                const paymentId = `${formId}-payment-${payment.id}`;

                return (
                  <InputGroup key={payment.id} aria-label={`Pembayaran ${index + 1}`} className="h-11 bg-background focus-within:border-primer-40">
                    <FieldLabel htmlFor={`${paymentId}-method`} className="sr-only">Metode Pembayaran</FieldLabel>
                    <Select
                      value={payment.payment_method || null}
                      onValueChange={(method) => updatePayment(payment.id, { payment_method: method ?? "" })}
                      disabled={busy}
                      required
                    >
                      <SelectTrigger
                        id={`${paymentId}-method`}
                        className="h-full w-2/5 shrink-0 rounded-none rounded-s-lg border-0 border-e border-input bg-transparent px-2.5 focus:ring-0 focus-visible:bg-muted dark:bg-transparent"
                      >
                        <SelectValue className="block min-w-0 truncate" placeholder="Metode">
                          {paymentMethods.find(({ value }) => value === payment.payment_method)?.label}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        {paymentMethods.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FieldLabel htmlFor={`${paymentId}-amount`} className="sr-only">Nominal Pembayaran</FieldLabel>
                    <InputGroupInput
                      id={`${paymentId}-amount`}
                      className="h-full min-w-0 px-2.5 text-right tabular-nums focus:ring-0"
                      inputMode="decimal"
                      value={formatRupiahInput(payment.amount)}
                      onChange={(event) => {
                        const amount = parseRupiahInput(event.target.value);
                        if (amount !== null) updatePayment(payment.id, { amount });
                      }}
                      placeholder="Rp 0"
                      required
                    />
                    {payments.length > 1 && (
                      <InputGroupAddon align="inline-end" className="shrink-0">
                        <InputGroupButton
                          size="icon-sm"
                          className="hover:text-destructive"
                          aria-label={`Hapus pembayaran ${index + 1}`}
                          onClick={() => removePayment(payment.id)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </InputGroupButton>
                      </InputGroupAddon>
                    )}
                  </InputGroup>
                );
              })}
            </div>

            <Button type="button" variant="outline" size="sm" className="gap-2" aria-label="Tambah baris pembayaran" onClick={addPayment}>
              <Plus size={16} aria-hidden="true" />
              Tambah
            </Button>
          </fieldset>
        </form>
      )}
    </AppModal>
  );
}
