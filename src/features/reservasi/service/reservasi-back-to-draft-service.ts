import axios from "axios";
import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";
import { getApiResponseErrorMessage } from "@/lib/api-error";

type BackToDraftResponse = {
  success: boolean;
  message?: string;
  error?: string;
};

export const backToDraftReservasi = async (salesOrderId: number, notes: string) => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const { data } = await axios.post<BackToDraftResponse>(
    `${API_URLS.sro}approval/back-to-draft`,
    {
      model: "SalesOrder",
      form: "SalesOrder",
      id: salesOrderId,
      uid: getAuthEmployeeId(),
      notes: notes.trim() || undefined,
    },
    { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } },
  );

  if (!data.success) {
    throw new Error(getApiResponseErrorMessage(data, "Reservasi gagal dikembalikan ke Draft."));
  }

  return data;
};
