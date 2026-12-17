import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";
import axios from "axios";
import type { RefundDetail, RefundDetailResponse, UpdateRefundPayload } from "../types/refund";
import { getRefundAuthHeaders } from "./refund-service";

type RequestSalesRefundUpdateResponse = {
  success: boolean;
  message?: string;
};

export async function requestSalesRefundUpdate(refundId: number, notes: string | null): Promise<void> {
  const headers = getRefundAuthHeaders();
  const { data } = await axios.post<RequestSalesRefundUpdateResponse>(
    `${API_URLS.sro}approval/request-sales-refund-update`,
    { id: refundId, uid: getAuthEmployeeId(), notes },
    { headers },
  );

  if (!data?.success) {
    throw new Error(data?.message || "Permintaan update refund gagal dikirim.");
  }
}

export async function updateRefund(refundId: number, payload: UpdateRefundPayload): Promise<RefundDetail> {
  const { data } = await axios.put<RefundDetailResponse>(
    `${API_URLS.sro}refunds/${refundId}`,
    payload,
    { headers: getRefundAuthHeaders() },
  );

  if (data?.data?.id !== refundId) {
    throw new Error("Format respons update refund tidak sesuai.");
  }
  return data.data;
}
