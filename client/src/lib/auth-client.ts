import { createAuthClient } from "better-auth/react";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const TOKEN_STORAGE_KEY = "pm_auth_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  basePath: "/api/auth",
  fetchOptions: {
    credentials: "include",
    onSuccess: (ctx) => {
      const authToken = ctx.response.headers.get("set-auth-token");
      if (authToken) {
        setStoredToken(authToken);
      }
    },
    auth: {
      type: "Bearer",
      token: () => getStoredToken() || "",
    },
  },
});

export async function fetchJwtToken(): Promise<string | null> {
  try {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/api/auth/token`, {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.token) {
      setStoredToken(data.token);
      return data.token as string;
    }
    return null;
  } catch {
    return null;
  }
}
