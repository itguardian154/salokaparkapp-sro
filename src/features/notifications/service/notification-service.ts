import axios from "axios";
import API_URLS from "@/config/env";
import type { NotificationResponse } from "../types/notification";

const notificationUrl = `${API_URLS.sro}notifications`;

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

export async function getNotifications(signal?: AbortSignal) {
  const { data } = await axios.get<NotificationResponse>(
    notificationUrl,
    {
      params: {
        per_page: 20,
        unread_only: 1,
      },
      headers: getAuthHeaders(),
      signal,
      timeout: 10000,
    },
  );

  return data;
}

export async function markNotificationAsRead(id: string) {
  await axios.patch(
    `${notificationUrl}/${encodeURIComponent(id)}/read`,
    null,
    {
      headers: getAuthHeaders(),
      timeout: 10000,
    },
  );
}

