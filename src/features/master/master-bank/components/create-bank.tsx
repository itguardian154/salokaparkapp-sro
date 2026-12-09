import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FaSave } from "react-icons/fa";
import { FaPlus } from "react-icons/fa6";
import { useState } from "react";
import type { CreateAkunBankPayload } from "../types/akun-bank";


type CreateMasterProps = {
  open: boolean;
  onClose: () => void;
};


const CreateMasterAkunBank = ({
  open,
  onClose,
}: CreateMasterProps) => {
  const [formData, setFormData] = useState<CreateAkunBankPayload>({
    name: "",
    account_number: "",
    is_active: true,
  });


  const clearForm = () => {
    setFormData({
      name: "",
      account_number: "",
      is_active: true,
    });
  };

  const handleClose = () => {
    clearForm();
    onClose();
  };


  return (
    <AppModal
      open={open}
      onClose={handleClose}
      title="Tambah Master Bank"
      icon={<FaPlus />}
      className="max-w-lg max-h-[70vh]"
      footer={
        <div className="flex justify-end gap-3">
          {" "}
          <Button variant="destructive" onClick={handleClose}>
            Batal{" "}
          </Button>
          <Button variant="primer" onClick={() => {}}>
            <FaSave size={14} />
            {"Simpan"}
          </Button>
        </div>
      }
    >
      <AppModal.Section title="Master Bank" showHeader={false}>
           <div className="space-y-4">
        <Field>
          <FieldLabel>Nama Bank <span className="text-xs text-red-500">*</span></FieldLabel>

          <Input
            placeholder="Masukkan nama bank"
            value={formData.name}
            onChange={(event) => {
              const value = event.target.value;
              setFormData((current) => ({ ...current, name: value }));
            }}
          />
        </Field>
        <Field>
          <FieldLabel>Nomor Rekening <span className="text-xs text-red-500">*</span></FieldLabel>
          <Input
            placeholder="Masukkan nomor rekening"
            value={formData.account_number}
            onChange={(event) => {
              const value = event.target.value;
              setFormData((current) => ({ ...current, account_number: value }));
            }}
          />
        </Field>
        </div>
      </AppModal.Section>
    </AppModal>
  );
};

export default CreateMasterAkunBank;
