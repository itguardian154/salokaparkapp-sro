import axios from "axios";
import API_URLS from "@/config/env";
import type {
  PaymentMethodDetail,
  PaymentMethodListResponse,
  PaymentMethodPayload,
  PaymentMethodQueryParams,
  PaymentMethodRecord,
} from "../types/payment-method";

const paymentMethodUrl = `${API_URLS.sro}payment-methods`;

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");
  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
}

export async function getPaymentMethods(
  params: PaymentMethodQueryParams,
  signal?: AbortSignal,
): Promise<PaymentMethodListResponse> {
  const { data } = await axios.get<PaymentMethodListResponse | PaymentMethodRecord[]>(paymentMethodUrl, {
    headers: getAuthHeaders(),
    params,
    signal,
  });
  const result = Array.isArray(data) ? { data } : data;
  if (!Array.isArray(result?.data)) throw new Error("Format daftar metode pembayaran tidak sesuai.");
  return result;
}

export async function getActivePaymentMethods(signal: AbortSignal): Promise<PaymentMethodRecord[]> {
  const methods = new Map<number, PaymentMethodRecord>();
  let lastPage = 1;

  for (let page = 1; page <= lastPage; page += 1) {
    const result = await getPaymentMethods(
      { page, per_page: 100, "filter[is_active]": "1" },
      signal,
    );

    if (page === 1) {
      const totalPages = Number(result.meta?.last_page ?? result.last_page);
      if (Number.isSafeInteger(totalPages) && totalPages > 1) lastPage = totalPages;
    }

    for (const record of result.data) {
      const id = Number(record.id);
      if (record.is_active !== false && Number.isSafeInteger(id) && id > 0 && record.name?.trim()) {
        methods.set(id, { ...record, id });
      }
    }
  }

  return [...methods.values()];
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
