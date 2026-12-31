import API_URLS from "@/config/env";
import axios from "axios";
import type {
  CreateDepositAdjustmentPayload,
  DepositAdjustmentListParams,
  DepositAdjustmentListResponse,
  DepositAdjustmentProduct,
  DepositDetail,
  DepositListParams,
  DepositListResponse,
  DepositSourceListParams,
  DepositSourceListResponse,
  DepositTicketPreview,
  DepositTicketSelection,
} from "../types/deposit";

const depositUrl = `${API_URLS.sro}deposits`;
const depositSourcesUrl = `${API_URLS.sro}deposit-sources`;
const depositAdjustmentsUrl = `${API_URLS.sro}deposit-adjustments`;

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
}

export async function getDeposits(
  params: DepositListParams,
  signal: AbortSignal,
): Promise<DepositListResponse> {
  const { data } = await axios.get<DepositListResponse>(depositUrl, {
    headers: getAuthHeaders(),
    params,
    signal,
  });

  if (!Array.isArray(data?.data)) {
    throw new Error("Format respons daftar deposit tidak sesuai.");
  }

  return data;
}

export async function getDepositSources(
  params: DepositSourceListParams,
  signal: AbortSignal,
): Promise<DepositSourceListResponse> {
  const { data } = await axios.get<DepositSourceListResponse>(depositSourcesUrl, {
    headers: getAuthHeaders(),
    params,
    signal,
  });

  if (!Array.isArray(data?.data)) {
    throw new Error("Format respons daftar sumber deposit tidak sesuai.");
  }

  return data;
}

export async function getDepositAdjustments(
  params: DepositAdjustmentListParams,
  signal: AbortSignal,
): Promise<DepositAdjustmentListResponse> {
  const { data } = await axios.get<DepositAdjustmentListResponse>(depositAdjustmentsUrl, {
    headers: getAuthHeaders(),
    params,
    signal,
  });

  if (!Array.isArray(data?.data)) {
    throw new Error("Format respons daftar penyesuaian deposit tidak sesuai.");
  }

  return data;
}

export async function createDepositAdjustment(payload: CreateDepositAdjustmentPayload): Promise<void> {
  await axios.post(depositAdjustmentsUrl, payload, {
    headers: getAuthHeaders(),
  });
}

export async function getDepositAdjustmentProducts(signal: AbortSignal): Promise<DepositAdjustmentProduct[]> {
  const { data } = await axios.get<{ data: DepositAdjustmentProduct[] }>(`${depositAdjustmentsUrl}/products`, {
    headers: getAuthHeaders(),
    signal,
  });

  if (!Array.isArray(data?.data)) {
    throw new Error("Format respons produk tiket tidak sesuai.");
  }

  return data.data;
}

export async function getDepositDetail(id: string, signal: AbortSignal): Promise<DepositDetail> {
  const { data } = await axios.get<{ data: DepositDetail }>(`${depositUrl}/${id}`, {
    headers: getAuthHeaders(),
    signal,
  });

  const detail = data?.data;
  if (typeof detail?.deposit_number !== "string") {
    throw new Error("Format respons detail deposit tidak sesuai.");
  }

  return {
    ...detail,
    sources: Array.isArray(detail.sources) ? detail.sources : [],
    adjustments: Array.isArray(detail.adjustments) ? detail.adjustments : [],
    allocations: Array.isArray(detail.allocations) ? detail.allocations : [],
    ledgers: Array.isArray(detail.ledgers) ? detail.ledgers : [],
  };
}

export async function getDepositPrintPreview(id: number, signal: AbortSignal): Promise<Blob> {
  const { data } = await axios.get<Blob>(`${depositUrl}/${id}/print-preview`, {
    headers: { ...getAuthHeaders(), Accept: "application/pdf, text/html, application/json" },
    responseType: "blob",
    signal,
  });

  const mimeType = data.type.split(";")[0];
  if (!data.size || (mimeType !== "application/pdf" && mimeType !== "text/html")) {
    throw new Error("Format pratinjau cetak deposit tidak sesuai.");
  }

  return data;
}

export async function previewTicketDeposit(
  selection: DepositTicketSelection,
  signal: AbortSignal,
): Promise<DepositTicketPreview> {
  const { data } = await axios.post<{ data: DepositTicketPreview }>(
    `${depositUrl}/preview`,
    selection,
    { headers: getAuthHeaders(), signal },
  );
  const preview = data?.data;
  if (
    typeof preview?.eligible !== "boolean" ||
    !Number.isInteger(preview.valid_count) ||
    !Number.isInteger(preview.invalid_count) ||
    !Number.isFinite(preview.total_amount) ||
    !Array.isArray(preview.tickets)
  ) {
    throw new Error("Format preview deposit tidak sesuai.");
  }

  return { ...preview, tickets: preview.tickets.filter((ticket) => typeof ticket === "string") };
}

export async function createTicketDeposit(
  selection: DepositTicketSelection,
  confirmationToken: string,
): Promise<void> {
  const { data } = await axios.post<{ deposits: unknown[]; sources: unknown[] }>(
    depositUrl,
    { ...selection, confirmation_token: confirmationToken },
    { headers: getAuthHeaders() },
  );

  if (!Array.isArray(data?.deposits) || !Array.isArray(data.sources)) {
    throw new Error("Pengajuan deposit belum dapat dikonfirmasi dari respons server.");
  }
}
