import { useId, useRef, useState, type FormEvent } from "react";
import { FaSave, FaUserEdit } from "react-icons/fa";
import { FaPlus } from "react-icons/fa6";
import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  isTransfer,
  paymentMethodSchema,
  type PaymentMethodFormValues,
} from "../schemas/payment-method";
import {
  createPaymentMethod,
  getPaymentMethodErrorMessage,
  updatePaymentMethod,
} from "../service/payment-method";
import type { PaymentMethodRecord } from "../types/payment-method";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type PaymentMethodFormProps = {
  method?: PaymentMethodRecord;
  onClose: () => void;
  onSaved: () => void;
};

export default function PaymentMethodForm({
  method,
  onClose,
  onSaved,
}: PaymentMethodFormProps) {
  const formId = useId();
  const [values, setValues] = useState<PaymentMethodFormValues>({
    name: method?.name ?? "",
    type: method?.type ?? "",
    account_number: method?.account_number ?? "",
    is_active: method?.is_active ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  function update<K extends keyof PaymentMethodFormValues>(
    key: K,
    value: PaymentMethodFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const validation = paymentMethodSchema.safeParse(values);
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    const payload = {
      ...validation.data,
      is_active: method ? validation.data.is_active : true,
    };

    setError(null);
    setSubmitting(true);
    submittingRef.current = true;
    try {
      if (method) await updatePaymentMethod(method.id, payload);
      else await createPaymentMethod(payload);
    } catch (error: unknown) {
      setError(
        getPaymentMethodErrorMessage(
          error,
          "Gagal menyimpan metode pembayaran.",
        ),
      );
      return;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }

    toast.add({
      title: method
        ? "Metode pembayaran berhasil diperbarui"
        : "Metode pembayaran berhasil ditambahkan",
      type: "success",
      timeout: 4000,
    });
    onSaved();
  }

  return (
    <AppModal
      open
      onClose={() => {
        if (!submittingRef.current) onClose();
      }}
      title={method ? "Edit Metode Pembayaran" : "Tambah Metode Pembayaran"}
      icon={method ? <FaUserEdit /> : <FaPlus />}
      className="max-w-xl max-h-[70vh]"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="destructive" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primer"
            disabled={submitting}
          >
            <FaSave size={14} />
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <AppModal.Section title="Metode Pembayaran" showHeader={false}>
        <form id={formId} onSubmit={handleSubmit}>
          <fieldset disabled={submitting} className="flex flex-col gap-3">
            <Field>
              <FieldLabel htmlFor={`${formId}-name`}>
                Nama <span className="text-red-500">*</span>
              </FieldLabel>
              <Input
                placeholder="Masukkan nama metode pembayaran"
                id={`${formId}-name`}
                value={values.name}
                onChange={(event) => update("name", event.target.value)}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${formId}-type`}>
                Tipe <span className="text-red-500">*</span>
              </FieldLabel>

              <Select
                value={values.type ?? ""}
                onValueChange={(value) => {
                  if (value) update("type", value);
                }}
              >
                <SelectTrigger id={`${formId}-type`}>
                  <SelectValue placeholder="Pilih tipe pembayaran">
                    {values.type === "cash"
                      ? "Tunai"
                      : values.type === "transfer"
                        ? "Transfer"
                        : values.type === "debit"
                          ? "Debit"
                          : values.type === "credit"
                            ? "Credit"
                            : values.type === "fintech"
                              ? "Fintech"
                              : values.type === "deposit"
                                ? "Deposit"
                                : values.type === "guarantee_letter"
                                  ? "Surat Keterangan"
                                  : values.type === "other"
                                    ? "Other"
                                    : undefined}
                  </SelectValue>
                </SelectTrigger>

                <SelectContent align="start" alignItemWithTrigger={false}>
                  <SelectItem value="cash">Tunai</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                  <SelectItem value="debit">Debit</SelectItem>
                  <SelectItem value="credit">Credit</SelectItem>
                  <SelectItem value="fintech">Fintech</SelectItem>
                  <SelectItem value="deposit">Deposit</SelectItem>
                  <SelectItem value="guarantee_letter">
                    Surat Keterangan
                  </SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {isTransfer(values.type) && (
              <Field>
                <FieldLabel htmlFor={`${formId}-account-number`}>
                  Nomor Rekening <span className="text-red-500">*</span>
                </FieldLabel>
                <Input
                  id={`${formId}-account-number`}
                  inputMode="numeric"
                  placeholder="Masukkan nomor rekening"
                  value={values.account_number}
                  onChange={(event) =>
                    update("account_number", event.target.value)
                  }
                  required
                />
              </Field>
            )}
            {method && (
              <Field>
                <FieldLabel htmlFor={`${formId}-status`}>Status</FieldLabel>
                <Select
                  value={values.is_active ? "Aktif" : "Nonaktif"}
                  onValueChange={(value) =>
                    update("is_active", value === "Aktif")
                  }
                >
                  <SelectTrigger id={`${formId}-status`}>
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent align="start" alignItemWithTrigger={false}>
                    <SelectItem value="Aktif">Aktif</SelectItem>
                    <SelectItem value="Nonaktif">Nonaktif</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}
        </form>
      </AppModal.Section>
    </AppModal>
  );
}
