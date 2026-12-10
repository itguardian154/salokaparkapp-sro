import API_URLS from "@/config/env";
import axios from "axios";
import type { RefundDetail, RefundDetailResponse, RefundListResponse, RefundQueryParams } from "../types/refund";

const refundUrl = `${API_URLS.sro}refunds`;

export function getRefundAuthHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
}

export async function getRefunds(
  params: RefundQueryParams,
  signal: AbortSignal,
): Promise<RefundListResponse> {
  const { data } = await axios.get<RefundListResponse>(refundUrl, {
    params,
    signal,
    headers: getRefundAuthHeaders(),
  });

  if (!Array.isArray(data?.data) || !data.meta) {
    throw new Error("Format respons daftar refund tidak sesuai.");
  }

  return data;
}

export async function getRefundDetail(id: string, signal: AbortSignal): Promise<RefundDetail> {
  const { data } = await axios.get<RefundDetailResponse>(`${refundUrl}/${id}`, {
    signal,
    headers: getRefundAuthHeaders(),
  });

  if (typeof data?.data?.id !== "number") {
    throw new Error("Format respons detail refund tidak sesuai.");
  }

  return data.data;
}

export async function uploadRefundProof(refundId: number, proof: File): Promise<void> {
  const body = new FormData();
  body.append("proof", proof);

  const { data } = await axios.post<{ data: { id: number } }>(
    `${refundUrl}/${refundId}/proof`,
    body,
    { headers: getRefundAuthHeaders() },
  );

  if (data?.data?.id !== refundId) {
    throw new Error("Format respons upload bukti bayar tidak sesuai.");
  }
}
