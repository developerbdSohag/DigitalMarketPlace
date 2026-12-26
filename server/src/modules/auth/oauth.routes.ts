import { Router, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../../config/auth.js";
import { env } from "../../config/env.js";

const router = Router();

function resolveSafeClientOrigin(raw?: string): string {
  const candidate = (raw || "").trim().replace(/\/+$/, "");
  if (candidate) {
    const allowed =
      env.allowedOrigins.includes(candidate) ||
      candidate === env.clientUrl ||
      (candidate.startsWith("https://") &&
        candidate.endsWith(".vercel.app") &&
        candidate.includes("pixelmart")) ||
      (!env.isProd && candidate.startsWith("http://localhost:"));
    if (allowed) return candidate;
  }
  return env.clientUrl;
}

function resolveSafeNextPath(raw?: string): string {
  const next = (raw || "").trim();
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
    return next;
  }
  return "";
}

/**
 * First-party Google OAuth starter.
 * Runs top-level inside the Google Sign-In popup (or tab fallback) on the API origin
 * so Better Auth's OAuth `state` cookie is always stored first-party (fixing Safari ITP,
 * Chrome third-party cookie blocking, and Incognito failures).
 */
router.get("/google-start", async (req: Request, res: Response) => {
  const clientOrigin = resolveSafeClientOrigin(req.query.clientOrigin as string | undefined);
  const nextPath = resolveSafeNextPath(req.query.next as string | undefined);
  const mode = req.query.mode === "popup" ? "popup" : "";
  const modeQs = mode ? `mode=popup&` : "";
  const clientCallback = `${clientOrigin}/auth/callback`;

  if (!env.googleClientId || !env.googleClientSecret) {
    return res.redirect(`${clientCallback}?${modeQs}error=google_not_configured`);
  }

  try {
    const bridgeParams = new URLSearchParams({ clientOrigin });
    if (nextPath) bridgeParams.set("next", nextPath);
    if (mode) bridgeParams.set("mode", mode);
    const bridgeUrl = `${env.betterAuthUrl}/api/v1/auth/oauth-bridge?${bridgeParams.toString()}`;
    const errorCallbackURL = `${clientCallback}?${modeQs}error=google_cancelled`;

    const auth = getAuth();
    const internalReq = new Request(`${env.betterAuthUrl}/api/auth/sign-in/social`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: clientOrigin,
        cookie: req.headers.cookie || "",
      },
      body: JSON.stringify({
        provider: "google",
        callbackURL: bridgeUrl,
        errorCallbackURL,
        disableRedirect: true,
      }),
    });

    const authRes = await auth.handler(internalReq);

    // Forward all Better Auth Set-Cookie headers as first-party cookies on the API domain
    const setCookies =
      typeof (authRes.headers as any).getSetCookie === "function"
        ? ((authRes.headers as any).getSetCookie() as string[])
        : [];
    if (setCookies.length > 0) {
      for (const c of setCookies) {
        res.append("Set-Cookie", c);
      }
    } else {
      const single = authRes.headers.get("set-cookie");
      if (single) res.append("Set-Cookie", single);
    }

    const data: any = await authRes.json().catch(() => null);
    if (!authRes.ok || !data?.url) {
      return res.redirect(`${clientCallback}?error=google_start_failed`);
    }

    return res.redirect(302, data.url);
  } catch {
    return res.redirect(`${clientCallback}?error=google_start_failed`);
  }
});

/**
 * First-party OAuth completion bridge.
 * Reads the newly created Better Auth session cookie on the API domain and hands the
 * session token to the client callback page via URL #fragment (never logged by servers).
 */
router.get("/oauth-bridge", async (req: Request, res: Response) => {
  const clientOrigin = resolveSafeClientOrigin(req.query.clientOrigin as string | undefined);
  const nextPath = resolveSafeNextPath(req.query.next as string | undefined);
  const mode = req.query.mode === "popup" ? "popup" : "";
  const modeQs = mode ? `mode=popup&` : "";
  const clientCallback = `${clientOrigin}/auth/callback`;

  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    const sessionToken = session?.session?.token;
    if (!session || !sessionToken) {
      console.warn("[oauth-bridge] no session cookie found on bridge request");
      return res.redirect(`${clientCallback}?${modeQs}error=session_not_found`);
    }

    if ((session.user as any)?.status === "blocked") {
      return res.redirect(`${clientCallback}?${modeQs}error=account_blocked`);
    }

    const fragment = new URLSearchParams({ pm_token: sessionToken });
    if (nextPath) fragment.set("next", nextPath);
    if (mode) fragment.set("mode", mode);
    const cbUrl = `${clientCallback}${mode ? "?mode=popup" : ""}#${fragment.toString()}`;
    return res.redirect(302, cbUrl);
  } catch (err) {
    console.error("[oauth-bridge] error:", err);
    return res.redirect(`${clientCallback}?${modeQs}error=oauth_bridge_failed`);
  }
});

export default router;
