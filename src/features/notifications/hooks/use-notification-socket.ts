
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

const reverbPort = Number(
  import.meta.env.VITE_REVERB_PORT ??
    (reverbScheme === "https" ? 443 : 8080),
);

const authEndpoint =
  import.meta.env.VITE_REVERB_AUTH_ENDPOINT ||
  `${API_URLS.sro}broadcasting/auth`;

const isConfigured = Boolean(reverbKey && reverbHost);

export default function useNotificationSocket(
  onNotification: () => void,
) {
  const [connectionStatus, setConnectionStatus] =
    useState<NotificationConnectionStatus>(
      isConfigured ? "connecting" : "unconfigured",
    );

  useEffect(() => {
    if (!isConfigured) return;

    const token = localStorage.getItem("token");

    if (
      !token ||
      !Number.isInteger(reverbPort) ||
      reverbPort < 1 ||
      reverbPort > 65535
    ) {
      setConnectionStatus("failed");
      return;
    }

    let echo: Echo<"reverb">;

    try {
      const employeeId = getAuthEmployeeId();

      echo = new Echo({
        broadcaster: "reverb",
        Pusher,
        key: reverbKey!,
        wsHost: reverbHost!,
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

      let active = true;

      const pusher = echo.connector.pusher;

      const handleConnectionChange = (states: {
        current: string;
        previous: string;
      }) => {
        if (!active) return;

        console.log("Reverb connection:", states.current);

        if (states.current === "connected") {
          console.log("berhasil bos")
          setConnectionStatus("authorizing");
        } else if (states.current === "connecting") {
          setConnectionStatus("connecting");
        } else if (states.current === "disconnected") {
          setConnectionStatus("disconnected");
        } else if (
          states.current === "unavailable" ||
          states.current === "failed"
        ) {
          setConnectionStatus("failed");
        }
      };

      pusher.connection.bind(
        "state_change",
        handleConnectionChange,
      );

      const channelName = `notifications.${employeeId}`;

      echo
        .private(channelName)
        .subscribed(() => {
          if (!active) return;

          console.log("Reverb channel subscribed:", channelName);

          setConnectionStatus("connected");
          onNotification();
        })
        .notification(() => {
          if (active) onNotification();
        })
        .error((error: unknown) => {
          if (!active) return;

          console.error(
            "Gagal subscribe channel notifikasi Reverb:",
            error,
          );

          setConnectionStatus("failed");
        });

      return () => {
        active = false;

        pusher.connection.unbind(
          "state_change",
          handleConnectionChange,
        );

        echo.leave(channelName);
        echo.disconnect();
      };
    } catch (error) {
      console.error("Gagal menyiapkan client Reverb:", error);
      setConnectionStatus("failed");
    }
  }, [onNotification]);

  return {
    connectionStatus,
    connected: connectionStatus === "connected",
  };
}
