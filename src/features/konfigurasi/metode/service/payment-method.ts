import axios from "axios";
import API_URLS from "@/config/env";
import type {
  PaymentMethodDetail,
  PaymentMethodListResponse,
  PaymentMethodPayload,
  PaymentMethodQueryParams,
} from "../types/payment-method";

const paymentMethodUrl = `${API_URLS.sro}payment-methods`;

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");
  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
}

export async function getPaymentMethods(params: PaymentMethodQueryParams, signal?: AbortSignal) {
  const response = await axios.get<PaymentMethodListResponse>(paymentMethodUrl, {
    headers: getAuthHeaders(),
    params,
    signal,
  });
  return response.data;
}

export async function getPaymentMethod(id: number, signal?: AbortSignal) {
  const response = await axios.get<{ data: PaymentMethodDetail }>(`${paymentMethodUrl}/${id}`, {
    headers: getAuthHeaders(),
    signal,
  });
  return response.data.data;
}

export async function createPaymentMethod(payload: PaymentMethodPayload) {
  const response = await axios.post<{ data: PaymentMethodDetail }>(paymentMethodUrl, payload, {
    headers: getAuthHeaders(),
  });
  return response.data.data;
}

export async function updatePaymentMethod(id: number, payload: PaymentMethodPayload) {
  const response = await axios.put<{ data: PaymentMethodDetail }>(`${paymentMethodUrl}/${id}`, payload, {
    headers: getAuthHeaders(),
  });
  return response.data.data;
}

export function getPaymentMethodErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    const response = error.response?.data;
    const errors = Object.values(response?.errors ?? {}).flat();
    if (errors.length) return errors.join(" ");
    if (response?.message) return response.message;
  }
  return error instanceof Error ? error.message : fallback;
}
