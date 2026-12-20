import axios from "axios";
import API_URLS from "@/config/env";
import type { ReportQueryParams, ReportResponse } from "../types/reports";

export async function getReport(params: ReportQueryParams, signal?: AbortSignal): Promise<ReportResponse> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  const { data } = await axios.get<ReportResponse>(`${API_URLS.sro}sales-orders/report`, {
    params,
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!Array.isArray(data?.data?.rows)) {
    throw new Error("Format respons report tidak sesuai.");
  }
  return data;
}
