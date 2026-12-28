import axios from "axios";
import API_URLS from "@/config/env";
import type { DashboardOverviewData, DashboardOverviewParams } from "../types/dashboard-overview";

export async function getDashboardOverview(params: DashboardOverviewParams, signal: AbortSignal) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  const { data } = await axios.get<{ data: DashboardOverviewData }>(`${API_URLS.sro}dashboard/event-orders`, {
    params,
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });

  return data.data;
}
