import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";
import axios from "axios";

export type TicketAdjustmentApprovalDocument = "TicketRescheduleRequest" | "DepositSource" | "DepositAdjustment";

type ApprovalResponse = {
  success: boolean;
  can_approve?: boolean;
  message?: string;
};

async function postTicketAdjustmentApproval(
  endpoint: "can-approve" | "approve",
  document: TicketAdjustmentApprovalDocument,
  id: number | string,
  signal?: AbortSignal,
): Promise<ApprovalResponse> {
  const requestId = Number(id);
  if (!Number.isSafeInteger(requestId) || requestId <= 0) {
    throw new Error("ID pengajuan tidak valid.");
  }

  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  try {
    const { data } = await axios.post<ApprovalResponse>(
      `${API_URLS.sro}approval/${endpoint}`,
      {
        model: document,
        form: document === "DepositSource" ? "Deposit" : document,
        id: requestId,
        uid: getAuthEmployeeId(),
      },
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, signal },
    );

    if (endpoint === "can-approve" && data?.can_approve === false) return data;
    if (!data?.success) throw new Error(data?.message || "Proses approval gagal.");
    return data;
  } catch (error) {
    if (axios.isAxiosError<ApprovalResponse>(error)) {
      if (endpoint === "can-approve" && error.response?.status === 403) {
        return { success: false, can_approve: false };
      }
      if (error.response?.data?.message) throw new Error(error.response.data.message);
    }
    throw error;
  }
}

export async function canApproveTicketAdjustment(
  document: TicketAdjustmentApprovalDocument,
  id: number | string,
  signal: AbortSignal,
): Promise<boolean> {
  const result = await postTicketAdjustmentApproval("can-approve", document, id, signal);
  return result.success === true && result.can_approve === true;
}

export function approveTicketAdjustment(document: TicketAdjustmentApprovalDocument, id: number | string) {
  return postTicketAdjustmentApproval("approve", document, id);
}
