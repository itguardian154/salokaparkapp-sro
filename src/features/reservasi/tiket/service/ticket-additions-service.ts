import API_URLS from "@/config/env";
import axios from "axios";
import type {
  CreateTicketAdditionPayload,
  TicketAdditionPreviewData,
  TicketAdditionResponse,
  TicketAdditionResult,
} from "../types/ticket-additions";
import { getTicketAuthHeaders } from "./tiket-service";

const ticketAdditionsUrl = (salesOrderId: number) =>
  `${API_URLS.sro}sales-orders/${salesOrderId}/ticket-additions`;

export async function createTicketAddition(salesOrderId: number, payload: CreateTicketAdditionPayload) {
  const { data } = await axios.post<TicketAdditionResponse<TicketAdditionResult>>(ticketAdditionsUrl(salesOrderId), payload, {
    headers: getTicketAuthHeaders(),
  });
  return data;
}

export async function previewTicketAddition(
  salesOrderId: number,
  payload: CreateTicketAdditionPayload,
  signal: AbortSignal,
) {
  const { data } = await axios.post<TicketAdditionResponse<TicketAdditionPreviewData>>(
    `${ticketAdditionsUrl(salesOrderId)}/preview`,
    payload,
    { headers: getTicketAuthHeaders(), signal },
  );
  return data;
}
