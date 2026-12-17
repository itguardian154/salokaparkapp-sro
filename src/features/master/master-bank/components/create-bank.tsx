import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FaSave } from "react-icons/fa";
import { FaPlus } from "react-icons/fa6";
import { useState } from "react";
import type { CreateAkunBankPayload } from "../types/akun-bank";
import {
  createAkunBankFormSchema,
  type CreateAkunBankFormValues,
} from "../schemas/akun-bank";

type CreateMasterProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateAkunBankPayload) => Promise<void>;
  submitting?: boolean;
};

type AkunBankFormData = CreateAkunBankFormValues;

type ValidationErrors = Partial<Record<keyof CreateAkunBankFormValues, string>>;

const CreateMasterAkunBank = ({
  open,
  onClose,
  onSubmit,
  submitting = false,
}: CreateMasterProps) => {
  const [formData, setFormData] = useState<AkunBankFormData>({
    account_name: "",
    account_number: "",
    bank_name: "",
    branch_name: "",
    is_active: true,
  });

  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {},
  );

  const clearForm = () => {
    setFormData({
      account_name: "",
      account_number: "",
      bank_name: "",
      branch_name: "",
      is_active: true,
    });
  };

  const handleClose = () => {
    clearForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const validation = createAkunBankFormSchema.safeParse(formData);

    if (!validation.success) {
      const nextErrors: ValidationErrors = {};
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof CreateAkunBankFormValues;
        nextErrors[field] ??= issue.message;
      });
      setValidationErrors(nextErrors);
      return;
    }

    setValidationErrors({});
    const payload: CreateAkunBankPayload = {
      ...validation.data,
      is_active: true,
    };

    try {
      await onSubmit(payload);
      clearForm();
    } catch {
      // Parent menampilkan toast error; pertahankan isian agar bisa dicoba lagi.
    }
  };

  return (
    <AppModal
      open={open}
      onClose={handleClose}
      title="Tambah Master Bank"
      icon={<FaPlus />}
      footer={
        <div className="flex justify-end gap-3">
          {" "}
          <Button variant="destructive" onClick={handleClose}>
            Cancel{" "}
          </Button>
          <Button variant="primer" onClick={() => void handleSubmit()}>
            <FaSave size={14} />
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <AppModal.Section title="Master Bank" showHeader={false}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field>
            <FieldLabel>
              Nama Pemilik Rekening{" "}
              <span className="text-xs text-red-500">*</span>
            </FieldLabel>

            <Input
              placeholder="Masukkan pemilik rekening"
              value={formData.account_name}
              onChange={(event) => {
                const value = event.target.value;
                setFormData((current) => ({ ...current, account_name: value }));
              }}
            />

            {validationErrors.account_name && (
              <p role="alert" className="text-xs text-red-500">
                {validationErrors.account_name}
              </p>
            )}
          </Field>

          <Field>
            <FieldLabel>
              Nomor Rekening <span className="text-xs text-red-500">*</span>
            </FieldLabel>
            <Input
              placeholder="Masukkan nomor rekening"
              value={formData.account_number}
              onChange={(event) => {
                const value = event.target.value;
                setFormData((current) => ({
                  ...current,
                  account_number: value,
                }));
              }}
            />
            {validationErrors.account_number && (
              <p role="alert" className="text-xs text-red-500">
                {validationErrors.account_number}
              </p>
            )}
          </Field>

          <Field>
            <FieldLabel>
              Nama Bank <span className="text-xs text-red-500">*</span>
            </FieldLabel>

            <Input
              placeholder="Masukkan nama bank"
              value={formData.bank_name}
              onChange={(event) => {
                const value = event.target.value;
                setFormData((current) => ({ ...current, bank_name: value }));
              }}
            />

            {validationErrors.bank_name && (
              <p role="alert" className="text-xs text-red-500">
                {validationErrors.bank_name}
              </p>
            )}
          </Field>

          <Field>
            <FieldLabel>
              Nama Cabang <span className="text-xs text-red-500">*</span>
            </FieldLabel>

            <Input
              placeholder="Masukkan nama cabang"
              value={formData.branch_name}
              onChange={(event) => {
                const value = event.target.value;
                setFormData((current) => ({ ...current, branch_name: value }));
              }}
            />

            {validationErrors.branch_name && (
              <p role="alert" className="text-xs text-red-500">
                {validationErrors.branch_name}
              </p>
            )}
          </Field>
        </div>
      </AppModal.Section>
    </AppModal>
  );
};

export default CreateMasterAkunBank;
