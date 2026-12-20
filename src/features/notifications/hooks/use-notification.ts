import { useCallback, useEffect, useRef, useState } from "react";
import {
  getNotifications,
  markNotificationAsRead,
} from "../service/notification-service";
import type { NotificationResponse } from "../types/notification";
import useNotificationSocket from "./use-notification-socket";

export default function useNotifications() {
  const [inbox, setInbox] = useState<NotificationResponse>({
    data: [],
    unread_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    requestRef.current?.abort();
    setRefreshKey((prev) => prev + 1);
  }, []);
  const { connected, connectionStatus } = useNotificationSocket(refresh);

  useEffect(() => {
    const controller = new AbortController();
    requestRef.current = controller;

    const fetchNotifications = async () => {
      setLoading(true);
      setLoadError(null);

      try {
        const response = await getNotifications(controller.signal);

        if (controller.signal.aborted) return;

        setInbox({
          data: response.data.filter((item) => !item.is_read),
          unread_count: response.unread_count,
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Gagal mengambil notifikasi", error);
          setLoadError("Gagal memuat notifikasi. Silakan coba lagi.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchNotifications();

    return () => controller.abort();
  }, [refreshKey]);

  const markAsRead = async (id: string) => {
    await markNotificationAsRead(id);
    setInbox((current) => {
      const data = current.data.filter((item) => item.id !== id);
      if (data.length === current.data.length) return current;

      return {
        data,
        unread_count: Math.max(0, current.unread_count - 1),
      };
    });
    refresh();
  };

  return {
    notifications: inbox.data,
    unreadCount: inbox.unread_count,
    loading,
    loadError,
    connected,
    connectionStatus,
    markAsRead,
    refresh,
  };
}
