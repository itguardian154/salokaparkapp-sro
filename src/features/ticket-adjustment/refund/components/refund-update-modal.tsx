import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { formatRupiahInput, parseRupiahInput } from "@/lib/utils";
import { Loader2, Send } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { FaSave } from "react-icons/fa";
import { FaPen } from "react-icons/fa6";
import { useRefundUpdate } from "../hooks/use-refund-update";
import type { RefundDetail } from "../types/refund";

type RefundUpdateModalProps = {
  refund: RefundDetail;
  mode: "request" | "edit";
  onClose: () => void;
  onSaved: (detail?: RefundDetail) => void;
};

const accountFields = [
  { name: "bank_name", label: "Bank", maxLength: 255 },
  { name: "bank_branch", label: "Cabang", maxLength: 255 },
  { name: "account_name", label: "Nama Pemilik Rekening", maxLength: 255 },
  { name: "account_number", label: "Nomor Rekening", maxLength: 100 },
  { name: "account_phone", label: "Nomor Telepon", maxLength: 50 },
] as const;

function optionalText(form: FormData, field: string) {
  const value = form.get(field);
  return typeof value === "string" ? value.trim() || null : null;
}

export default function RefundUpdateModal({ refund, mode, onClose, onSaved }: RefundUpdateModalProps) {
  const id = useId();
  const editing = mode === "edit";
  const [amount, setAmount] = useState(() => String(refund.refund_amount ?? ""));
  const { requestUpdate, saveUpdate, submitting, error } = useRefundUpdate(refund.id);

  function close() {
    if (!submitting) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const saved = editing
      ? await saveUpdate({
        refund_amount: Number(amount),
        bank_name: optionalText(form, "bank_name"),
        bank_branch: optionalText(form, "bank_branch"),
        account_name: optionalText(form, "account_name"),
        account_number: optionalText(form, "account_number"),
        account_phone: optionalText(form, "account_phone"),
      })
      : await requestUpdate(optionalText(form, "notes"));

    if (saved) {
      toast.add({
        title: editing ? "Perubahan refund berhasil disimpan" : "Permintaan update refund dikirim ke Sales",
        type: "success",
      });
      onSaved(saved.detail);
    }
  }

  return (
    <AppModal
      open
      onClose={close}
      title={editing ? "Edit Refund" : "Minta Update Sales"}
      icon={editing ? <FaPen size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
      className="max-w-lg max-h-[70vh]!"
      footer={
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="destructive" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={id} variant="primer" disabled={submitting}>
            {submitting ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : editing ? (
              <FaSave size={14} aria-hidden="true" />
            ) : (
              <Send size={14} aria-hidden="true" />
            )}
            {editing
              ? (submitting ? "Menyimpan..." : "Simpan Perubahan")
              : (submitting ? "Mengirim..." : "Kirim Permintaan")}
          </Button>
        </div>
      }
    >
      <form id={id} onSubmit={(event) => void handleSubmit(event)}>
        <AppModal.Section showHeader={false}>
          <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            {editing ? (
              <>
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor={`${id}-amount`}>
                    Nominal Refund <span className="text-xs text-red-500" aria-hidden="true">*</span>
                  </FieldLabel>
                  <Input
                    id={`${id}-amount`}
                    name="refund_amount"
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="Rp 0"
                    value={formatRupiahInput(amount)}
                    onChange={(event) => {
                      const nextAmount = parseRupiahInput(event.currentTarget.value);
                      if (nextAmount !== null) setAmount(nextAmount);
                    }}
                  />
                </Field>
                {accountFields.map(({ name, label, maxLength }) => {
                  const numeric = name === "account_number" || name === "account_phone";
                  const value = refund[name] ?? "";

                  return (
                    <Field key={name}>
                      <FieldLabel htmlFor={`${id}-${name}`}>{label}</FieldLabel>
                      <Input
                        id={`${id}-${name}`}
                        name={name}
                        maxLength={maxLength}
                        inputMode={numeric ? "numeric" : undefined}
                        pattern={numeric ? "[0-9]*" : undefined}
                        defaultValue={numeric ? String(value).replace(/\D/g, "") : value}
                        onInput={numeric ? (event) => {
                          const input = event.currentTarget;
                          input.value = input.value.replace(/\D/g, "");
                        } : undefined}
                      />
                    </Field>
                  );
                })}
              </>
            ) : (
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor={`${id}-notes`}>Catatan untuk Sales (opsional)</FieldLabel>
                <Textarea id={`${id}-notes`} name="notes" rows={3} />
              </Field>
            )}
          </fieldset>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
        </AppModal.Section>
      </form>
    </AppModal>
  );
}
