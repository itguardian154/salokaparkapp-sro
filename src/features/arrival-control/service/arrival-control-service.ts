import axios from "axios";
import API_URLS from "@/config/env";
import type {
  ArrivalConfirmationAction,
  ArrivalConfirmationResponse,
  ArrivalControlData,
  ArrivalControlResponse,
  FoodServingPayload,
} from "../types/arrival-control";

export const DEFAULT_ARRIVAL_CONTROL_PER_PAGE = 26;
const arrivalControlUrl = new URL("/api/arrival-control", API_URLS.sro).toString();

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");
  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
};

export const getArrivalControl = async (
  perPage = DEFAULT_ARRIVAL_CONTROL_PER_PAGE,
  signal?: AbortSignal,
): Promise<ArrivalControlData> => {
  const response = await axios.get<ArrivalControlResponse>(
    arrivalControlUrl,
    {
      params: { per_page: perPage },
      signal,
      headers: getAuthHeaders(),
    },
  );

  return response.data.data;
};

export const confirmArrivalGroup = async (
  salesOrderId: number,
  action: ArrivalConfirmationAction,
): Promise<ArrivalConfirmationResponse> => {
  const response = await axios.post<ArrivalConfirmationResponse>(
    `${arrivalControlUrl}/${salesOrderId}/${action}`,
    {},
    { headers: getAuthHeaders() },
  );

  return response.data;
};

export const confirmFoodServing = async (
  salesOrderId: number,
  payload: FoodServingPayload,
) => {
  const response = await axios.put<{ message?: string }>(
    `${arrivalControlUrl}/${salesOrderId}/food-serving`,
    payload,
    { headers: getAuthHeaders() },
  );

  return response.data;
};
