import axios from "axios";
import API_URLS from "@/config/env";
import type {
  InvoiceConfiguration,
  InvoiceConfigurationKey,
  InvoiceConfigurationPayload,
} from "../types/configuration";

type ConfigurationResponse = {
  data?: InvoiceConfiguration[] | { data?: InvoiceConfiguration[] };
};

function getHeaders() {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
}

async function listInvoiceConfigurations(): Promise<InvoiceConfiguration[]> {
  const response = await axios.get<ConfigurationResponse>(
    `${API_URLS.sro}configurations`,
    {
      headers: getHeaders(),
    }
  );

  const data = response.data.data;
  return Array.isArray(data) ? data : data?.data ?? [];
}

export async function getInvoiceConfigurations(): Promise<Record<string, string>> {
  const configurations = await listInvoiceConfigurations();
  return Object.fromEntries(
    configurations.filter((item) => item.is_active).map(({ key, value }) => [key, value]),
  );
}

export async function getInvoiceConfiguration(
  key: InvoiceConfigurationKey,
): Promise<InvoiceConfiguration | undefined> {
  const configurations = await listInvoiceConfigurations();
  return configurations.find((item) => item.key === key && item.is_active)
    ?? configurations.find((item) => item.key === key);
}

export async function saveInvoiceConfiguration(
  { key, value }: InvoiceConfigurationPayload,
): Promise<void> {
  const existing = await getInvoiceConfiguration(key);
  const url = `${API_URLS.sro}configurations`;
  const options = { headers: getHeaders() };
  const payload = { key, value, is_active: existing?.is_active ?? true };

  if (!existing) {
    await axios.post(url, payload, options);
    return;
  }

  if (existing.id == null || existing.id === "") {
    throw new Error("ID konfigurasi tidak tersedia.");
  }

  await axios.put(`${url}/${encodeURIComponent(existing.id)}`, payload, options);
}
