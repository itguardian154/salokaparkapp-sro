import axios from "axios";
import API_URLS from "@/config/env";

type WhatsAppCheckResponse = {
  success: boolean;
  phone: string;
  exists: boolean;
};

export async function checkWhatsAppNumber(phone: string, signal: AbortSignal) {
  const { data } = await axios.get<WhatsAppCheckResponse>(
    `${API_URLS.notifManager}check-wa/${encodeURIComponent(phone)}`,
    { signal, timeout: 10000, headers: { Accept: "application/json" } },
  );

  if (data?.success !== true || typeof data.exists !== "boolean") {
    throw new Error("Respons verifikasi WhatsApp tidak valid.");
  }

  return data.exists;
}
