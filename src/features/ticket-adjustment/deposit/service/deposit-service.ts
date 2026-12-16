import API_URLS from "@/config/env";
import axios from "axios";
import type {
  DepositDetail,
  DepositSourceListParams,
  DepositSourceListResponse,
  DepositTicketPreview,
  DepositTicketSelection,
} from "../types/deposit";

const depositUrl = `${API_URLS.sro}deposits`;
const depositSourcesUrl = `${API_URLS.sro}deposit-sources`;

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token tidak ditemukan. Silakan login kembali.");

  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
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

export async function getDepositDetail(id: string, signal: AbortSignal): Promise<DepositDetail> {
  const { data } = await axios.get<{ data: DepositDetail }>(`${depositUrl}/${id}`, {
    headers: getAuthHeaders(),
    signal,
  });

  if (typeof data?.data?.deposit_number !== "string") {
    throw new Error("Format respons detail deposit tidak sesuai.");
  }

  return data.data;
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
