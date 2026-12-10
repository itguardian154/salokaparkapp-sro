import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useId, useState, type FormEvent } from "react";
import { FaSave, FaUserEdit } from "react-icons/fa";
import { createAkunBankFormSchema } from "../schemas/akun-bank";
import type { AkunBankRecord, UpdateAkunBankPayload } from "../types/akun-bank";

type EditMasterProps = {
  akun: AkunBankRecord;
  submitting: boolean;
  submitError: string | null;
  onClose: () => void;
  onSubmit: (payload: UpdateAkunBankPayload) => Promise<void>;
};

const fields = [
  { name: "account_name", label: "Nama Pemilik Rekening" },
  { name: "account_number", label: "Nomor Rekening" },
  { name: "bank_name", label: "Nama Bank" },
  { name: "branch_name", label: "Nama Cabang" },
] as const;

const EditMasterAkunBank = ({
  akun,
  submitting,
  submitError,
  onClose,
  onSubmit,
}: EditMasterProps) => {
  const formId = useId();
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const formData = new FormData(event.currentTarget);
    const validation = createAkunBankFormSchema.safeParse({
      ...Object.fromEntries(formData),
      is_active: formData.get("is_active") === "1",
    });

    if (!validation.success) {
      setValidationError(validation.error.issues[0]?.message ?? "Data akun bank tidak valid.");
      return;
    }

    setValidationError(null);
    for (const { name } of fields) {
      formData.set(name, validation.data[name]);
    }

    try {
      await onSubmit(formData);
    } catch {
      // Pesan dari hook ditampilkan di modal.
    }
  };

  return (
    <AppModal
      open
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Edit Master Bank"
      icon={<FaUserEdit />}
      className="max-w-lg max-h-[70vh]"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="destructive" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="primer" disabled={submitting}>
            <FaSave size={14} />
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <AppModal.Section title="Master Bank" showHeader={false}>
        <form id={formId} onSubmit={handleSubmit}>
          <fieldset disabled={submitting} className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {fields.map(({ name, label }) => (
              <Field key={name}>
                <FieldLabel htmlFor={`${formId}-${name}`}>{label}</FieldLabel>
                <Input
                  id={`${formId}-${name}`}
                  name={name}
                  defaultValue={akun[name]}
                  required
                />
              </Field>
            ))}
            <Field>
              <FieldLabel htmlFor={`${formId}-status`}>Status</FieldLabel>
              <select
                id={`${formId}-status`}
                name="is_active"
                defaultValue={akun.is_active ? "1" : "0"}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </select>
            </Field>
          </fieldset>
          {(validationError || submitError) && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {validationError || submitError}
            </p>
          )}
        </form>
      </AppModal.Section>
    </AppModal>
  );
};

export default EditMasterAkunBank;
