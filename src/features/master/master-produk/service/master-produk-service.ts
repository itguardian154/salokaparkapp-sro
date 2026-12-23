import axios from "axios";
import API_URLS from "@/config/env";
import type {
  ProdukDetailResponse,
  ProdukBonusPayload,
  ProdukListResponse,
  ProdukQueryParams,
  CreateProdukPayload,
  UpdateProdukPayload,
} from "../types/master-produk";

type CreateProdukResponse = {
  data?: { id?: number | string };
  id?: number | string;
};

function getCreatedProdukId(response: CreateProdukResponse): number | null {
  const id = Number(response?.data?.id ?? response?.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function appendProdukBonus(formData: FormData, bonus: ProdukBonusPayload) {
  if (bonus.has_bonus !== undefined) {
    formData.append("has_bonus", bonus.has_bonus ? "1" : "0");
  }
  if (bonus.bonus_buy_qty !== undefined) {
    formData.append("bonus_buy_qty", String(bonus.bonus_buy_qty));
  }
  if (bonus.bonus_get_qty !== undefined) {
    formData.append("bonus_get_qty", String(bonus.bonus_get_qty));
  }
}

export const createMasterProduk = async (
  payload: CreateProdukPayload,
  attachments: File[] = [],
): Promise<number | null> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const url = `${API_URLS.sro}products`;
  const headers = { Authorization: `Bearer ${token}` };

  if (attachments.length === 0) {
    const response = await axios.post<CreateProdukResponse>(url, payload, { headers });
    return getCreatedProdukId(response.data);
  }

  const formData = new FormData();
  formData.append("name", payload.name);
  formData.append("product_category_id", String(payload.product_category_id));
  formData.append("description", payload.description);
  formData.append("price", String(payload.price));
  formData.append("day_type", payload.day_type);
  formData.append("min_qty", String(payload.min_qty));
  // Laravel menerima boolean multipart sebagai 1/0; teks "true"/"false" ditolak.
  formData.append("is_active", payload.is_active ? "1" : "0");
  appendProdukBonus(formData, payload);
  payload.department_owners.forEach((owner, index) => {
    formData.append(
      `department_owners[${index}][department_id]`,
      owner.department_id,
    );
    formData.append(
      `department_owners[${index}][department_name]`,
      owner.department_name,
    );
  });
  formData.append("reference_file", attachments[0]);

  const response = await axios.post<CreateProdukResponse>(url, formData, { headers });
  return getCreatedProdukId(response.data);
};

export const updateMasterProduk = async (
  id: number,
  payload: UpdateProdukPayload,
  referenceFile?: File | null,
): Promise<void> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  if (!referenceFile) {
    await axios.put(`${API_URLS.sro}products/${id}`, payload, { headers });
    return;
  }

  const formData = new FormData();
  formData.append("name", payload.name);
  formData.append("product_category_id", String(payload.product_category_id));
  formData.append("description", payload.description);
  formData.append("price", String(payload.price));
  formData.append("day_type", payload.day_type);
  // Laravel menerima boolean multipart sebagai 1/0; teks "true"/"false" ditolak.
  formData.append("is_active", payload.is_active ? "1" : "0");
  appendProdukBonus(formData, payload);
  payload.department_owners.forEach((owner, index) => {
    formData.append(
      `department_owners[${index}][department_id]`,
      owner.department_id,
    );
    formData.append(
      `department_owners[${index}][department_name]`,
      owner.department_name,
    );
  });
  formData.append("reference_file", referenceFile);

  await axios.put(`${API_URLS.sro}products/${id}`, formData, { headers });
};

export const getMasterProduk = async (
  params: ProdukQueryParams,
  signal?: AbortSignal,
): Promise<ProdukListResponse> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const response = await axios.get<ProdukListResponse>(
    `${API_URLS.sro}products`,
    {
      params,
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data;
};

export const getMasterProdukDetail = async (
  id: number,
  signal?: AbortSignal,
): Promise<ProdukDetailResponse> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const response = await axios.get<ProdukDetailResponse>(
    `${API_URLS.sro}products/${id}`,
    {
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data;
};
