import axios from "axios";
import API_URLS from "@/config/env";
import type { ReportPeriod, ReportQueryParams, ReportResponse } from "../types/reports";

export async function getReport(params: ReportQueryParams, signal?: AbortSignal): Promise<ReportResponse> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  const { data } = await axios.get<ReportResponse>(`${API_URLS.sro}sales-orders/report`, {
    params,
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!Array.isArray(data?.data?.rows) || !data.data.pagination) {
    throw new Error("Format respons report tidak sesuai.");
  }
  return data;
}

export async function exportReport(params: ReportPeriod, signal?: AbortSignal): Promise<Blob> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  const { data } = await axios.get<Blob>(`${API_URLS.sro}sales-orders/export`, {
    params,
    signal,
    responseType: "blob",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!data.size || /json|text\/html/i.test(data.type)) {
    throw new Error("Server tidak mengembalikan file report yang valid.");
  }

  return data;
}
