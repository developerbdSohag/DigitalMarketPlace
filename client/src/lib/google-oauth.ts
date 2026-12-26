import { API_BASE_URL } from "@/lib/auth-client";

export const OAUTH_CHANNEL_NAME = "pixelmart_oauth";
export const OAUTH_STORAGE_KEY = "pm_oauth_event";

export interface GooglePopupOptions {
  redirectTarget?: string | null;
  onSuccess: (token: string, nextPath: string) => void | Promise<void>;
  onError: (message: string) => void;
  onClose?: () => void;
}

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: "Google Sign-In is not configured on the server yet.",
  google_cancelled: "Google sign-in was cancelled. Please try again.",
  google_start_failed: "Could not connect to Google Sign-In. Please try again.",
  session_not_found: "We could not finish creating your Google session. Please try again.",
  account_blocked: "Your account has been suspended by an administrator.",
  oauth_bridge_failed: "Google sign-in failed while finishing setup. Please try again.",
};

export function mapOAuthError(code?: string | null): string {
  if (!code) return "Google sign-in failed. Please try again.";
  return ERROR_MESSAGES[code] || "Google sign-in failed. Please try again.";
}

function generateTicket(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random()
    .toString(36)
    .slice(2)}`;
}

/**
 * Opens Google's native "Choose an account" flow in a sleek centered popup window.
 * Uses a single-use MongoDB-backed OAuth ticket polled over HTTPS (plus postMessage,
 * BroadcastChannel, and localStorage as fast-path hints) so Google's COOP headers
 * and browser cookie partitioning can NEVER stop the user from entering the site.
 */
export function startGoogleAuthPopup({
  redirectTarget,
  onSuccess,
  onError,
  onClose,
}: GooglePopupOptions): () => void {
  const clientOrigin = window.location.origin;
  const safeNext =
    redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
      ? redirectTarget
      : "";
  const ticket = generateTicket();

  const params = new URLSearchParams({
    clientOrigin,
    mode: "popup",
    ticket,
  });
  if (safeNext) params.set("next", safeNext);

  const startUrl = `${API_BASE_URL}/api/v1/auth/google-start?${params.toString()}`;

  try {
    window.localStorage.removeItem(OAUTH_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }

  // Centered popup geometry
  const width = 500;
  const height = 650;
  const dualScreenLeft = window.screenLeft ?? window.screenX ?? 0;
  const dualScreenTop = window.screenTop ?? window.screenY ?? 0;
  const viewportW = window.innerWidth || document.documentElement.clientWidth || screen.width;
  const viewportH = window.innerHeight || document.documentElement.clientHeight || screen.height;
  const left = Math.max(0, Math.round(dualScreenLeft + (viewportW - width) / 2));
  const top = Math.max(0, Math.round(dualScreenTop + (viewportH - height) / 2));

  const features = `popup=yes,width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes,status=no,toolbar=no,menubar=no`;

  const popup = window.open("about:blank", "pixelmart_google_auth", features);

  // If browser blocked popups, fall back cleanly to same-tab OAuth
  if (!popup || popup.closed || typeof popup.closed === "undefined") {
    const tabParams = new URLSearchParams({ clientOrigin });
    if (safeNext) tabParams.set("next", safeNext);
    window.location.href = `${API_BASE_URL}/api/v1/auth/google-start?${tabParams.toString()}`;
    return () => {};
  }

  // Paint instant dark splash while connecting to Google
  try {
    popup.document.write(
      `<!doctype html><html><head><title>Sign in with Google · PixelMart</title><meta name="viewport" content="width=device-width,initial-scale=1"/></head>` +
        `<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1120;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;">` +
        `<div style="text-align:center;padding:24px">` +
        `<div style="width:40px;height:40px;margin:0 auto 16px;border:3px solid rgba(96,165,250,0.25);border-top-color:#38bdf8;border-radius:50%;animation:s .8s linear infinite"></div>` +
        `<div style="font-size:15px;font-weight:700;color:#f8fafc">Connecting to Google…</div>` +
        `<div style="font-size:12px;color:#94a3b8;margin-top:6px">Choose your Google account to continue to PixelMart</div>` +
        `</div><style>@keyframes s{to{transform:rotate(360deg)}}</style></body></html>`
    );
    popup.document.close();
  } catch {
    // ignore cross-origin write error
  }

  let finished = false;
  let polling = false;
  let pollStartedAt = Date.now();
  let closeNotified = false;
  let pollTimer: number | null = null;
  let closeTimer: number | null = null;
  let channel: BroadcastChannel | null = null;
  const MAX_POLL_MS = 2 * 60 * 1000; // keep listening up to 2 minutes (ticket TTL)

  const cleanup = () => {
    window.removeEventListener("message", handleWindowMessage);
    window.removeEventListener("storage", handleStorageEvent);
    if (channel) {
      try {
        channel.close();
      } catch {
        // ignore
      }
      channel = null;
    }
    if (pollTimer !== null) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
    if (closeTimer !== null) {
      window.clearInterval(closeTimer);
      closeTimer = null;
    }
  };

  const deliver = (payload: any) => {
    if (finished || !payload || typeof payload !== "object") return;
    if (payload.type === "PIXELMART_OAUTH_SUCCESS" && payload.token) {
      finished = true;
      cleanup();
      try {
        window.localStorage.removeItem(OAUTH_STORAGE_KEY);
      } catch {
        // ignore
      }
      try {
        if (!popup.closed) popup.close();
      } catch {
        // ignore
      }
      Promise.resolve(onSuccess(String(payload.token), String(payload.next || "")));
    } else if (payload.type === "PIXELMART_OAUTH_ERROR") {
      finished = true;
      cleanup();
      try {
        window.localStorage.removeItem(OAUTH_STORAGE_KEY);
      } catch {
        // ignore
      }
      try {
        if (!popup.closed) popup.close();
      } catch {
        // ignore
      }
      onError(mapOAuthError(payload.error));
    }
  };

  const pollTicket = async () => {
    if (finished || polling) return;
    polling = true;
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/oauth-ticket/${encodeURIComponent(ticket)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.status === "ready" && data?.token) {
        deliver({
          type: "PIXELMART_OAUTH_SUCCESS",
          token: data.token,
          next: data.next || "",
        });
      } else if (data?.status === "error" && data?.error) {
        deliver({
          type: "PIXELMART_OAUTH_ERROR",
          error: data.error,
        });
      }
    } catch {
      // transient network glitch; retry on next tick
    } finally {
      polling = false;
    }
  };

  const handleWindowMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    deliver(event.data);
  };

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key !== OAUTH_STORAGE_KEY || !event.newValue) return;
    try {
      deliver(JSON.parse(event.newValue));
    } catch {
      // ignore malformed payload
    }
  };

  window.addEventListener("message", handleWindowMessage);
  window.addEventListener("storage", handleStorageEvent);

  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(OAUTH_CHANNEL_NAME);
      channel.onmessage = (event) => deliver(event.data);
    } catch {
      channel = null;
    }
  }

  // Primary bulletproof channel: poll server-side single-use ticket every 800ms.
  // NEVER stop polling just because popup.closed turns true (COOP can report popup.closed=true
  // while the user is still choosing their Google account!).
  pollTimer = window.setInterval(() => {
    if (Date.now() - pollStartedAt > MAX_POLL_MS) {
      finished = true;
      cleanup();
      onClose?.();
      return;
    }
    pollTicket();
  }, 800);

  closeTimer = window.setInterval(() => {
    if (finished || closeNotified) return;
    try {
      if (popup.closed) {
        closeNotified = true;
        // Perform an immediate poll in case auth just completed, then re-enable button
        // WITHOUT cancelling pollTimer so late ticket delivery still signs the user in.
        pollTicket();
        window.setTimeout(() => {
          if (!finished) onClose?.();
        }, 1200);
      }
    } catch {
      // ignore cross-origin popup inspection errors
    }
  }, 800);

  popup.location.href = startUrl;
  try {
    popup.focus();
  } catch {
    // ignore focus restriction
  }

  return () => {
    if (!finished) {
      finished = true;
      cleanup();
    }
  };
}
