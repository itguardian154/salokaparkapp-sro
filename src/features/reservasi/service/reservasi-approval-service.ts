import axios from "axios";
import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";

export type ReservasiApprovalAction = "submit" | "approve" | "reject";

type ReservasiApprovalResponse = {
  success: boolean;
  can_approve?: boolean;
  can_accept_event_order?: boolean;
  message?: unknown;
  next_approvers?: unknown;
};

function readApprovalText(value: unknown): string | undefined {
  if (typeof value !== "string" || value.includes("[object Object]")) return undefined;
  return value.trim() || undefined;
}

function getApproverName(approver: unknown): string | undefined {
  if (!approver || typeof approver !== "object") return readApprovalText(approver);

  const { employee_name, name } = approver as { employee_name?: unknown; name?: unknown };
  return readApprovalText(employee_name) ?? readApprovalText(name);
}

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
};

const postApproval = async (
  endpoint: ReservasiApprovalAction | "can-approve" | "can-accept-event-order" | "accept-event-order",
  salesOrderId: number,
  document?: { model: "SalesOrder"; form: "SalesOrder" },
  signal?: AbortSignal,
) => {
  const headers = getAuthHeaders();
  try {
    const { data } = await axios.post<ReservasiApprovalResponse>(
      `${API_URLS.sro}approval/${endpoint}`,
      {
        ...document,
        id: salesOrderId,
        uid: getAuthEmployeeId(),
      },
      { headers, signal },
    );

    const message = readApprovalText(data.message);
    if (!data.success) throw new Error(message ?? "Proses approval reservasi gagal.");

    const nextApprovers = Array.isArray(data.next_approvers)
      ? data.next_approvers.map(getApproverName).filter((name) => name !== undefined)
      : [];
    return { ...data, message, next_approvers: nextApprovers };
  } catch (error) {
    if (axios.isAxiosError<ReservasiApprovalResponse>(error)) {
      const message = readApprovalText(error.response?.data?.message);
      if (message) throw new Error(message);
    }
    throw error;
  }
};

const salesOrderDocument = { model: "SalesOrder", form: "SalesOrder" } as const;

export const checkReservasiApprovalPermission = async (
  salesOrderId: number,
  signal?: AbortSignal,
): Promise<boolean> => {
  const response = await postApproval("can-approve", salesOrderId, salesOrderDocument, signal);
  return response.can_approve === true;
};

export const performReservasiApproval = (
  action: ReservasiApprovalAction,
  salesOrderId: number,
) => postApproval(action, salesOrderId, salesOrderDocument);

export const checkEventOrderAcceptPermission = async (
  salesOrderId: number,
  signal?: AbortSignal,
): Promise<boolean> => {
  const response = await postApproval("can-accept-event-order", salesOrderId, undefined, signal);
  return response.can_accept_event_order === true;
};

export const acceptReservasiEventOrders = (salesOrderId: number) =>
  postApproval("accept-event-order", salesOrderId);
