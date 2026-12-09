import axios from "axios";
import { useCallback, useState } from "react";
import type { UpdateAkunBankPayload } from "../types/akun-bank";
import { updateMasterAkunBank } from "../service/akun-bank";

type UpdateAkunBankrrorResponse = {
  message?: string;
  errors?: Record<string, string | string[]>;
};

const getUpdateAkunBankrrorMessage = (error: unknown) => {
  if (axios.isAxiosError<UpdateAkunBankrrorResponse>(error)) {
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
    : "Gagal memperbarui data produk.";
};

const useEditAkunBank = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (
    id: number,
    payload: UpdateAkunBankPayload,
  ) => {
    setLoading(true);
    setError(null);

    try {
      await updateMasterAkunBank(id, payload);
    } catch (err: unknown) {
      const message = getUpdateAkunBankrrorMessage(err);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  const clearError = useCallback(() => setError(null), []);

  return { submit, loading, error, clearError };
};

export default useEditAkunBank;