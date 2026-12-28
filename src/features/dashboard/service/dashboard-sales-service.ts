import axios from "axios";
import API_URLS from "@/config/env";
import type { DashboardSalesData, DashboardSalesParams } from "../types/dashboard-sales";

export async function getDashboardSales(params: DashboardSalesParams, signal: AbortSignal) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  const { data } = await axios.get<{ data: DashboardSalesData }>(`${API_URLS.sro}dashboard/sales`, {
    params,
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });

  return data.data;
}
