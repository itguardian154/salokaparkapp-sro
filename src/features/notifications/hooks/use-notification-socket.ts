import { useEffect, useRef, useState } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";

import API_URLS from "@/config/env";
import { getAuthEmployeeId } from "@/features/auth/utils/auth-storage";

type NotificationConnectionStatus =
  | "unconfigured"
  | "connecting"
  | "connected"
  | "disconnected"
  | "failed";

const reverbKey = import.meta.env.VITE_REVERB_APP_KEY?.trim();
const reverbHost = import.meta.env.VITE_REVERB_HOST?.trim();
const reverbScheme = import.meta.env.VITE_REVERB_SCHEME ?? "https";

const reverbPort = Number(
  import.meta.env.VITE_REVERB_PORT ?? (reverbScheme === "https" ? 443 : 8080),
);

const apiBaseUrl = API_URLS.sro.endsWith("/")
  ? API_URLS.sro
  : `${API_URLS.sro}/`;

const authEndpoint =
  import.meta.env.VITE_REVERB_AUTH_ENDPOINT ||
  new URL("broadcasting/auth", apiBaseUrl).toString();

const isConfigured = Boolean(reverbKey && reverbHost);

export default function useNotificationSocket(onNotification: () => void) {
  const [connectionStatus, setConnectionStatus] =
    useState<NotificationConnectionStatus>(
      isConfigured ? "connecting" : "unconfigured",
    );

  const callbackRef = useRef(onNotification);

  // Selalu gunakan callback terbaru tanpa membuat koneksi ulang.
  useEffect(() => {
    callbackRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    console.group("[Reverb] Initialization");

    console.log("Configuration:", {
      keyAvailable: Boolean(reverbKey),
      host: reverbHost,
      scheme: reverbScheme,
      port: reverbPort,
      authEndpoint,
    });

    console.groupEnd();

    if (!isConfigured) {
      console.error("[Reverb] Configuration incomplete");
      setConnectionStatus("unconfigured");
      return;
    }

    const token = localStorage.getItem("token");
    const employeeId = getAuthEmployeeId();

    console.log("[Reverb] Authentication:", {
      tokenAvailable: Boolean(token),
      employeeId,
    });

    if (!token || !employeeId) {
      console.error("[Reverb] Token or employee ID unavailable");
      setConnectionStatus("failed");
      return;
    }

    if (!Number.isInteger(reverbPort) || reverbPort < 1 || reverbPort > 65535) {
      console.error("[Reverb] Invalid port:", reverbPort);
      setConnectionStatus("failed");
      return;
    }

    let active = true;
    let echo: Echo<"reverb">;

    try {
      console.log("[Reverb] Creating Echo instance...");

      echo = new Echo({
        broadcaster: "reverb",
        Pusher,
        key: reverbKey!,
        cluster: "mt1",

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

      console.log("[Reverb] Echo instance created");

      const pusher = echo.connector.pusher;

      pusher.connection.bind(
        "state_change",
        (states: { current: string; previous: string }) => {
          if (!active) return;

          console.log("[Reverb] Connection state:", {
            previous: states.previous,
            current: states.current,
            socketId: pusher.connection.socket_id,
          });

          switch (states.current) {
            case "connected":
              setConnectionStatus("connected");
              break;

            case "connecting":
              setConnectionStatus("connecting");
              break;

            case "disconnected":
              setConnectionStatus("disconnected");
              break;

            case "unavailable":
            case "failed":
              setConnectionStatus("failed");
              break;
          }
        },
      );

      pusher.connection.bind("error", (error: unknown) => {
        console.error("[Reverb] WebSocket error:", error);
      });

      const channelName = `notifications.${employeeId}`;

      console.log("[Reverb] Subscribing private channel:", channelName);

      echo
        .private(channelName)
        .subscribed(() => {
          if (!active) return;

          console.log("[Reverb] Successfully subscribed:", channelName);
        })
        .notification((notification: unknown) => {
          if (!active) return;

          console.log("[Reverb] Notification received:", notification);

          callbackRef.current();
        })
        .error((error: unknown) => {
          if (!active) return;

          console.error("[Reverb] Channel subscription failed:", error);

          setConnectionStatus("failed");
        });

      return () => {
        active = false;

        console.log("[Reverb] Cleaning up connection...");

        echo.leave(channelName);
        echo.disconnect();

        console.log("[Reverb] Disconnected");
      };
    } catch (error) {
      console.error("[Reverb] Initialization failed:", error);
      setConnectionStatus("failed");
    }
  }, []);

  return {
    connectionStatus,
    connected: connectionStatus === "connected",
  };
}
