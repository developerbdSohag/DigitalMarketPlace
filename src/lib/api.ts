import { API_BASE_URL, getStoredToken } from "./auth-client";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions extends RequestInit {
  token?: string | null;
  skipJson?: boolean;
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { token, headers, body, skipJson, ...rest } = options;
  const resolvedToken = token !== undefined ? token : getStoredToken();

  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string>),
  };

  if (!(body instanceof FormData) && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (resolvedToken) {
    finalHeaders["Authorization"] = `Bearer ${resolvedToken}`;
  }

  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
  const res = await fetch(url, {
    ...rest,
    headers: finalHeaders,
    body,
    credentials: "include",
    cache: "no-store",
  });

  if (skipJson) {
    if (!res.ok) {
      const text = await res.text().catch(() => "Request failed");
      throw new ApiError(text || "Request failed", res.status);
    }
    return res as unknown as T;
  }

  const data = await res.json().catch(() => ({
    success: false,
    message: res.statusText || "Unexpected server response",
  }));

  if (!res.ok || data?.success === false) {
    throw new ApiError(
      data?.message || "Something went wrong. Please try again.",
      res.status,
      data?.code
    );
  }

  return data as T;
}

export async function downloadProtectedProduct(productId: string, fallbackName: string) {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE_URL}/api/v1/downloads/${encodeURIComponent(productId)}`, {
    method: "GET",
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Download failed." }));
    throw new ApiError(err.message || "Download failed.", res.status, err.code);
  }

  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || fallbackName;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
