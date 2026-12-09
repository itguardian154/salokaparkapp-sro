import axios from "axios";
import { useState } from "react";
import type { CreateAkunBankPayload } from "../types/akun-bank";
import { createMasterAkunBank } from "../service/akun-bank";


type CreateAkunBankrrorResponse = {
  message?: string;
  errors?: Record<string, string | string[]>;
};

const getCreateAkunBankErrorMessage = (error: unknown) => {
  if (axios.isAxiosError<CreateAkunBankrrorResponse>(error)) {
    const response = error.response?.data;
    const validationErrors = Object.values(response?.errors ?? {}).flatMap(
      (messages) => (Array.isArray(messages) ? messages : [messages]),
    );

    if (validationErrors.length > 0) {
      return `${response?.message ?? "Validasi gagal."} ${validationErrors.join(" ")}`;
    }

    if (response?.message) return response.message;
  }

  return error instanceof Error
    ? error.message
    : "Gagal menyimpan kategori produk.";
};

const useCreateAkunBank = () => {
  const [loading, setLoading] = useState(false);

  const submit = async (payload: CreateAkunBankPayload) => {
    setLoading(true);

    try {
      await createMasterAkunBank(payload);
    } catch (err: unknown) {
      const message = getCreateAkunBankErrorMessage(err);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  return { submit, loading };
};

export default useCreateAkunBank;
