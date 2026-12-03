import API_URLS from "@/config/env";
import axios from "axios";
import type { RefundListResponse, RefundQueryParams } from "../types/refund";

export async function getRefunds(
  params: RefundQueryParams,
  signal: AbortSignal,
): Promise<RefundListResponse> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  const { data } = await axios.get<RefundListResponse>(`${API_URLS.sro}refunds`, {
    params,
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });

  if (!Array.isArray(data?.data) || !data.meta) {
    throw new Error("Format respons daftar refund tidak sesuai.");
  }

  return data;
}
