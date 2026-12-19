import { useEffect, useState } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";

type NotificationConnectionStatus =
  | "unconfigured"
  | "connecting"
  | "authorizing"
  | "connected"
  | "disconnected"
  | "failed";

const reverbKey = import.meta.env.VITE_REVERB_APP_KEY?.trim();
const reverbHost = import.meta.env.VITE_REVERB_HOST?.trim();
const reverbScheme = import.meta.env.VITE_REVERB_SCHEME ?? "https";
const reverbPort = Number(import.meta.env.VITE_REVERB_PORT ?? (reverbScheme === "https" ? 443 : 8080));
const authEndpoint = import.meta.env.VITE_REVERB_AUTH_ENDPOINT || `${API_URLS.sro}broadcasting/auth`;
const isConfigured = Boolean(reverbKey && reverbHost);

export default function useNotificationSocket(onNotification: () => void) {
  const [connectionStatus, setConnectionStatus] = useState<NotificationConnectionStatus>(
    isConfigured ? "connecting" : "unconfigured",
  );

  useEffect(() => {
    if (!isConfigured) return;

    const token = localStorage.getItem("token");
    if (!token || !Number.isInteger(reverbPort) || reverbPort < 1 || reverbPort > 65535) {
      setConnectionStatus("failed");
      return;
    }

    let employeeId: string;
    let echo: Echo<"reverb">;

    try {
      employeeId = getAuthEmployeeId();
      echo = new Echo({
        broadcaster: "reverb",
        Pusher,
        key: reverbKey,
        wsHost: reverbHost,
        wsPort: reverbPort,
        wssPort: reverbPort,
        forceTLS: reverbScheme === "https",
        enabledTransports: ["ws", "wss"],
        enableStats: false,
        authEndpoint,
        auth: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        },
        withoutInterceptors: true,
      });
    } catch (error) {
      console.error("Gagal menyiapkan client Reverb:", error);
      setConnectionStatus("failed");
      return;
    }

    let active = true;
    const channelName = `notifications.${employeeId}`;
    const stopConnectionListener = echo.connector.onConnectionChange((status) => {
      if (!active) return;

      if (status === "connected") {
        console.log("ayoo sukses")
        setConnectionStatus("authorizing");
      } else if (status === "reconnecting") {
        setConnectionStatus("connecting");
      } else {
        setConnectionStatus(status);
      }
    });

    echo.private(channelName)
      .subscribed(() => {
        if (!active) return;
        setConnectionStatus("connected");
        // Refresh the inbox after subscribing, including after a reconnect.
        onNotification();
      })
      .notification(() => {
        if (active) onNotification();
      })
      .error((error: unknown) => {
        if (!active) return;
        console.error("Gagal subscribe channel notifikasi Reverb:", error);
        setConnectionStatus("failed");
      });

    return () => {
      active = false;
      stopConnectionListener();
      echo.leave(channelName);
      echo.disconnect();
    };
  }, [onNotification]);

  return {
    connectionStatus,
    connected: connectionStatus === "connected",
  };
}
