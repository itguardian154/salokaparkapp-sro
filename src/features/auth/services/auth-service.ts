import axios from "axios";
import API_URLS from "@/config/env";
import type { AuthProfile, LoginResponse } from "../types/auth";
import { clearAuthSession, saveAuthSession } from "../utils/auth-storage";

type AuthUser = NonNullable<LoginResponse["data"]>["user"];
type AuthMeResponse = {
  success: boolean;
  message?: string;
  data?: AuthUser | { user: AuthUser };
};

const LOGIN_TIMEOUT_MS = 8000;
let pendingLogin: Promise<void> | null = null;

function getSessionToken(): string | null {
  const url = new URL(window.location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));

  if (fragment.has("sro_token")) {
    const token = fragment.get("sro_token");
    fragment.delete("sro_token");
    url.hash = fragment.toString();
    window.history.replaceState(window.history.state, "", url);
    clearAuthSession();
    return token;
  }

  return localStorage.getItem("token");
}

async function requestLogin(): Promise<void> {
  try {
    const token = getSessionToken();
    if (!token) {
      throw new Error("Silakan masuk melalui Salokapark App.");
    }

    const { data: result } = await axios.get<AuthMeResponse>(
      `${API_URLS.sro}auth/me`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        timeout: LOGIN_TIMEOUT_MS,
      },
    );

    if (!result.success || !result.data) {
      throw new Error(result.message || "Gagal mengambil profil SRO.");
    }

    const user = "user" in result.data ? result.data.user : result.data;
    const session: AuthProfile = {
      department: user.department,
      grade: user.grade,
      sub_department: user.sub_department,
      user: { name: user.name },
      position: user.position,
      employee_id: String(user.employee_id),
      token,
      token_type: "Bearer",
      permissions: user.permissions,
    };

    saveAuthSession(session);
  } catch (error: unknown) {
    clearAuthSession();

    if (axios.isAxiosError<AuthMeResponse>(error)) {
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        throw new Error("Koneksi login terlalu lama. Silakan coba lagi.");
      }

      const apiMessage = error.response?.data?.message;
      throw new Error(apiMessage || error.message || "Login gagal.");
    }

    throw error;
  }
}

export function login(): Promise<void> {
  if (!pendingLogin) {
    pendingLogin = requestLogin().finally(() => {
      pendingLogin = null;
    });
  }

  return pendingLogin;
}
