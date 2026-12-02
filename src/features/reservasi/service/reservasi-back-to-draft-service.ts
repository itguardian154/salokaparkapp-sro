import axios from "axios";
import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";

type BackToDraftResponse = {
  success: boolean;
  message?: string;
};

export const backToDraftReservasi = async (salesOrderId: number, notes: string) => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  try {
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
      throw new Error(data.message ?? "Reservasi gagal dikembalikan ke Draft.");
    }

    return data;
  } catch (error) {
    if (axios.isAxiosError<BackToDraftResponse>(error) && error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }
    throw error;
  }
};
