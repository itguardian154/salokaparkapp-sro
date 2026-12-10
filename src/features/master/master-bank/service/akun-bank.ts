import axios from "axios";
import type { AkunBankDetailResponse, AkunBankListResponse, AkunBankQueryParams, CreateAkunBankPayload, UpdateAkunBankPayload } from "../types/akun-bank";
import API_URLS from "@/config/env";

// Get Master Akun Bank
export const getMasterAkunBank = async (
  params: AkunBankQueryParams,
  signal?: AbortSignal,
): Promise<AkunBankListResponse> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const response = await axios.get<AkunBankListResponse>(
    `${API_URLS.sro}bank-accounts`,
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

// Create Master Akun Bank
export const createMasterAkunBank = async (
  payload: CreateAkunBankPayload,
): Promise<void> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const url = `${API_URLS.sro}bank-accounts`;
  const headers = { Authorization: `Bearer ${token}` };

  await axios.post(url, payload, { headers });
};

// Get Detail Master Akun Bank
export const getMasterAkunBankDetail = async (
  id: number,
  signal?: AbortSignal,
): Promise<AkunBankDetailResponse> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  const response = await axios.get<AkunBankDetailResponse>(
    `${API_URLS.sro}bank-accounts/${id}`,
    {
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data;
};


export const updateMasterAkunBank = async (
  id: number,
  payload: UpdateAkunBankPayload,
): Promise<void> => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

   const url = `${API_URLS.sro}bank-accounts/${id}`;
  const headers = { Authorization: `Bearer ${token}` };

  await axios.put(url, payload, { headers });
};