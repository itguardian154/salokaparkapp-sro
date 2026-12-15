import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";
import axios from "axios";
import type {
  RescheduleDetail,
  RescheduleListResponse,
  RescheduleQueryParams,
  RescheduleTicketsPayload,
} from "../types/reschedule";

const rescheduleUrl = `${API_URLS.sro}ticket-reschedules`;

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
}

export async function rescheduleTickets(salesOrderId: number, payload: RescheduleTicketsPayload): Promise<void> {
  const { data } = await axios.put<{ message?: string; success?: boolean }>(
    `${API_URLS.sro}sales-orders/${salesOrderId}/tickets/reschedule`,
    payload,
    { headers: { ...getAuthHeaders(), "Content-Type": "application/json" } },
  );

  if (data?.success === false) {
    throw new Error(data.message ?? "Perubahan jadwal tiket gagal disimpan.");
  }
}

export async function getReschedules(
  params: RescheduleQueryParams,
  signal: AbortSignal,
): Promise<RescheduleListResponse> {
  const { data } = await axios.get<RescheduleListResponse>(rescheduleUrl, {
    params,
    signal,
    headers: getAuthHeaders(),
  });

  if (!Array.isArray(data?.data) || !data.meta) {
    throw new Error("Format respons daftar reschedule tidak sesuai.");
  }

  return data;
}

export async function getRescheduleDetail(id: string, signal: AbortSignal): Promise<RescheduleDetail> {
  type ApiDetail = Omit<RescheduleDetail, "tickets"> & { tickets: RescheduleDetail["tickets"] | string };
  const { data } = await axios.get<{ data: ApiDetail }>(`${rescheduleUrl}/${id}`, {
    signal,
    headers: getAuthHeaders(),
  });
  const detail = data?.data;

  if (typeof detail?.reschedule_number !== "string") {
    throw new Error("Format respons detail reschedule tidak sesuai.");
  }

  return { ...detail, tickets: Array.isArray(detail.tickets) ? detail.tickets : [] };
}

type RescheduleApprovalResponse = {
  success: boolean;
  can_approve?: boolean;
  message?: string;
};

async function postRescheduleApproval(
  endpoint: "can-approve" | "approve",
  id: RescheduleDetail["id"],
  signal?: AbortSignal,
): Promise<RescheduleApprovalResponse> {
  const requestId = Number(id);
  if (!Number.isSafeInteger(requestId) || requestId <= 0) {
    throw new Error("ID pengajuan reschedule tidak valid.");
  }

  const headers = getAuthHeaders();
  try {
    const { data } = await axios.post<RescheduleApprovalResponse>(
      `${API_URLS.sro}approval/${endpoint}`,
      {
        model: "TicketRescheduleRequest",
        form: "TicketRescheduleRequest",
        id: requestId,
        uid: getAuthEmployeeId(),
      },
      { headers, signal },
    );
    if (!data?.success) throw new Error(data?.message || "Proses approval reschedule gagal.");
    return data;
  } catch (error) {
    if (axios.isAxiosError<RescheduleApprovalResponse>(error) && error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }
    throw error;
  }
}

export async function canApproveReschedule(id: RescheduleDetail["id"], signal?: AbortSignal): Promise<boolean> {
  const result = await postRescheduleApproval("can-approve", id, signal);
  return result.can_approve === true;
}

export function approveReschedule(id: RescheduleDetail["id"]) {
  return postRescheduleApproval("approve", id);
}
