import axios from "axios";
import API_URLS from "@/config/env";
import type { EventOrderListParams, EventOrderResponse } from "../types/event-order";

export const getEventOrders = async (
  params: EventOrderListParams,
  signal?: AbortSignal,
): Promise<EventOrderResponse> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const { data } = await axios.get<EventOrderResponse>(
    `${API_URLS.sro}event-orders`,
    {
      params,
      signal,
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  return data;
};
