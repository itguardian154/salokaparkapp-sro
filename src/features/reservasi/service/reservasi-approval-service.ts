import axios from "axios";
import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";

export type ReservasiApprovalAction = "submit" | "approve" | "reject";

type ReservasiApprovalResponse = {
  success: boolean;
  can_approve?: boolean;
  can_accept_event_order?: boolean;
  message?: string;
  next_approvers?: string[];
};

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
): Promise<ReservasiApprovalResponse> => {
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

    if (!data.success) {
      throw new Error(data.message ?? "Proses approval reservasi gagal.");
    }

    return data;
  } catch (error) {
    if (axios.isAxiosError<ReservasiApprovalResponse>(error) && error.response?.data?.message) {
      throw new Error(error.response.data.message);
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
