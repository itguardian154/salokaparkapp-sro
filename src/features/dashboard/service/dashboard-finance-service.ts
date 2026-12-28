import axios from "axios";
import API_URLS from "@/config/env";
import type { DashboardFinanceData, DashboardFinanceParams } from "../types/dashboard-finance";

export async function getDashboardFinance(params: DashboardFinanceParams, signal: AbortSignal) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  const { data } = await axios.get<{ data: DashboardFinanceData }>(`${API_URLS.sro}dashboard/finance`, {
    params,
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });

  return data.data;
}
