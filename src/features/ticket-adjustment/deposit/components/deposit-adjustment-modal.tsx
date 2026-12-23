import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatRupiah, formatRupiahInput, parseRupiahInput } from "@/lib/utils";
import { Loader2, Plus, Ticket, Trash2 } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { createDepositAdjustment } from "../service/deposit-service";
import {
  depositAdjustmentTypeLabels,
  depositVoucherTypeLabels,
  type CreateDepositAdjustmentPayload,
  type DepositRecord,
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

function calculateVoucherAmount(rows: VoucherDraft[]) {
  const decimalPlaces = rows.reduce(
    (max, row) => Math.max(max, row.unitAmount.split(".")[1]?.length ?? 0),
    0,
  );

  // Sum scaled decimal values before converting to the API's numeric amount.
  const total = rows.reduce((sum, row) => {
    const quantity = Number(row.quantity);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) return sum;

    const [whole, fraction = ""] = row.unitAmount.split(".");
    const unitAmount = BigInt((whole || "0") + fraction.padEnd(decimalPlaces, "0"));
    return sum + unitAmount * BigInt(quantity);
  }, 0n);

  const digits = total.toString().padStart(decimalPlaces + 1, "0");
  return Number(decimalPlaces ? `${digits.slice(0, -decimalPlaces)}.${digits.slice(-decimalPlaces)}` : digits);
}

export default function DepositAdjustmentModal({ deposit, onClose, onSaved }: DepositAdjustmentModalProps) {
  const formId = useId();
  const nextId = useRef(1);
  const submitLock = useRef(false);
  const [rows, setRows] = useState<VoucherDraft[]>([{ id: 0, unitAmount: "", quantity: "1" }]);
  const [transactionDate, setTransactionDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const details: CreateDepositAdjustmentPayload["details"] = rows.map((row) => ({
    voucher_type: "FOOD",
    unit_amount: Number(row.unitAmount),
    quantity: Number(row.quantity),
  }));
  const quantity = details.reduce((total, item) => total + item.quantity, 0);
  const amount = calculateVoucherAmount(rows);
  const balance = Number(deposit.balance);
  const validDetails = details.length > 0 && details.every((item) =>
    Number.isFinite(item.unit_amount) && item.unit_amount > 0 &&
    Number.isSafeInteger(item.quantity) && item.quantity > 0,
  );
  const exceedsBalance = Number.isFinite(balance) && amount > balance;
  const canSubmit = !submitting && validDetails && Number.isSafeInteger(quantity) &&
    Number.isFinite(amount) && Number.isFinite(balance) && amount > 0 && !exceedsBalance;

  function updateRow(id: number, changes: Partial<Omit<VoucherDraft, "id">>) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...changes } : row));
  }

  function close() {
    if (!submitLock.current) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || submitLock.current) return;

    submitLock.current = true;
    setSubmitting(true);
    setError(undefined);
    try {
      await createDepositAdjustment({
        deposit_id: deposit.id,
        type: "VOUCHER_CONVERSION",
        amount,
        transaction_date: transactionDate || null,
        quantity,
        details,
        notes: notes.trim() || null,
      });
    } catch (error) {
      setError(getApiErrorMessage(error, "Gagal mengajukan penyesuaian deposit."));
      return;
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }

    toast.add({ title: "Penyesuaian deposit berhasil diajukan.", type: "success" });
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
          <Button type="button" variant="outline" onClick={close} disabled={submitting}>Batal</Button>
          <Button type="submit" form={formId} variant="success" disabled={!canSubmit}>
            {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {submitting ? "Memproses..." : "Ajukan Penggunaan"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <dl className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div>
            <dt className="text-xs text-muted-foreground">Nomor Deposit</dt>
            <dd className="text-sm font-semibold">{deposit.deposit_number}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Saldo Deposit</dt>
            <dd className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatRupiah(deposit.balance)}
            </dd>
          </div>
        </dl>

        <fieldset disabled={submitting} className="min-w-0 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium">Jenis Penggunaan</p>
              <p className="rounded-xl border bg-background px-3.5 py-2.5 text-sm">{depositAdjustmentTypeLabels.VOUCHER_CONVERSION}</p>
            </div>
            <Field>
              <FieldLabel htmlFor={`${formId}-date`}>Tanggal Transaksi (opsional)</FieldLabel>
              <Input
                id={`${formId}-date`}
                type="date"
                value={transactionDate}
                onChange={(event) => setTransactionDate(event.currentTarget.value)}
              />
            </Field>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Rincian Voucher</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const id = nextId.current++;
                  setRows((current) => [...current, { id, unitAmount: "", quantity: "1" }]);
                }}
              >
                <Plus aria-hidden="true" /> Tambah Voucher
              </Button>
            </div>
            {rows.map((row) => (
              <div key={row.id} className="space-y-3 rounded-xl border bg-background p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{depositVoucherTypeLabels.FOOD}</span>
                  {rows.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Hapus rincian voucher"
                      className="text-destructive"
                      onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor={`${formId}-unit-${row.id}`}>Nominal Satuan</FieldLabel>
                    <Input
                      id={`${formId}-unit-${row.id}`}
                      type="text"
                      inputMode="decimal"
                      placeholder="Rp 0"
                      required
                      value={formatRupiahInput(row.unitAmount)}
                      onChange={(event) => {
                        const unitAmount = parseRupiahInput(event.currentTarget.value);
                        if (unitAmount !== null) updateRow(row.id, { unitAmount });
                      }}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${formId}-quantity-${row.id}`}>Jumlah Voucher</FieldLabel>
                    <Input
                      id={`${formId}-quantity-${row.id}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      required
                      value={row.quantity}
                      onChange={(event) => updateRow(row.id, { quantity: event.currentTarget.value })}
                    />
                  </Field>
                </div>
                <p className="text-right text-xs text-muted-foreground">
                  Subtotal <span className="font-semibold text-foreground">{formatRupiah(calculateVoucherAmount([row]))}</span>
                </p>
              </div>
            ))}
          </div>

          <Field>
            <FieldLabel htmlFor={`${formId}-notes`}>Catatan (opsional)</FieldLabel>
            <Textarea id={`${formId}-notes`} value={notes} onChange={(event) => setNotes(event.currentTarget.value)} rows={3} />
          </Field>
        </fieldset>

        <dl className="space-y-2 rounded-xl border bg-muted/30 p-4 text-sm">
          <div className="flex justify-between gap-3">
            <dt>Total Voucher</dt>
            <dd className="font-medium tabular-nums">{formatRupiah(quantity, false)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
            <dt>Total Penggunaan</dt>
            <dd className="tabular-nums">{formatRupiah(amount)}</dd>
          </div>
        </dl>
        {exceedsBalance && <p role="alert" className="text-sm text-destructive">Total penggunaan melebihi saldo deposit.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </form>
    </AppModal>
  );
}
