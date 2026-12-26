import { Router, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../../config/auth.js";
import { getDb } from "../../config/db.js";
import { env } from "../../config/env.js";

const router = Router();
const TICKET_PREFIX = "oauth_ticket:";
const TICKET_TTL_MS = 2 * 60 * 1000; // 2 minutes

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

function resolveSafeTicket(raw?: string): string {
  const ticket = (raw || "").trim();
  if (/^[a-zA-Z0-9_-]{16,80}$/.test(ticket)) return ticket;
  return "";
}

/**
 * First-party Google OAuth starter.
 * Runs top-level inside the Google Sign-In popup (or tab fallback) on the API origin
 * so Better Auth's OAuth `state` cookie is always stored first-party.
 */
router.get("/google-start", async (req: Request, res: Response) => {
  const clientOrigin = resolveSafeClientOrigin(req.query.clientOrigin as string | undefined);
  const nextPath = resolveSafeNextPath(req.query.next as string | undefined);
  const mode = req.query.mode === "popup" ? "popup" : "";
  const ticket = resolveSafeTicket(req.query.ticket as string | undefined);
  const modeQs = mode ? `mode=popup&` : "";
  const clientCallback = `${clientOrigin}/auth/callback`;

  if (!env.googleClientId || !env.googleClientSecret) {
    return res.redirect(`${clientCallback}?${modeQs}error=google_not_configured`);
  }

  try {
    const bridgeParams = new URLSearchParams({ clientOrigin });
    if (nextPath) bridgeParams.set("next", nextPath);
    if (mode) bridgeParams.set("mode", mode);
    if (ticket) bridgeParams.set("ticket", ticket);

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
      console.error("[google-start] failed to get oauth url:", authRes.status, data);
      return res.redirect(`${clientCallback}?${modeQs}error=google_start_failed`);
    }

    return res.redirect(302, data.url);
  } catch (err) {
    console.error("[google-start] exception:", err);
    return res.redirect(`${clientCallback}?${modeQs}error=google_start_failed`);
  }
});

/**
 * First-party OAuth completion bridge.
 * 1) Reads the newly created Better Auth session cookie on the API domain.
 * 2) If a popup `ticket` is present, stores a single-use 2-minute ticket in MongoDB's
 *    existing `verification` collection so the parent tab receives the token regardless
 *    of browser COOP / BroadcastChannel / localStorage / cookie partitioning.
 * 3) Also passes the token via URL #fragment to /auth/callback as direct/fallback handoff.
 */
router.get("/oauth-bridge", async (req: Request, res: Response) => {
  const clientOrigin = resolveSafeClientOrigin(req.query.clientOrigin as string | undefined);
  const nextPath = resolveSafeNextPath(req.query.next as string | undefined);
  const mode = req.query.mode === "popup" ? "popup" : "";
  const ticket = resolveSafeTicket(req.query.ticket as string | undefined);
  const modeQs = mode ? `mode=popup&` : "";
  const clientCallback = `${clientOrigin}/auth/callback`;

  const saveErrorTicket = async (errorCode: string) => {
    if (!ticket) return;
    try {
      await getDb().collection("verification").updateOne(
        { identifier: `${TICKET_PREFIX}${ticket}` },
        {
          $set: {
            identifier: `${TICKET_PREFIX}${ticket}`,
            value: JSON.stringify({ error: errorCode }),
            expiresAt: new Date(Date.now() + TICKET_TTL_MS),
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
    } catch {
      // ignore ticket write error
    }
  };

  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    const sessionToken = session?.session?.token;
    if (!session || !sessionToken) {
      console.warn("[oauth-bridge] no session cookie found on bridge request", {
        hasCookie: Boolean(req.headers.cookie),
        hasTicket: Boolean(ticket),
      });
      await saveErrorTicket("session_not_found");
      return res.redirect(`${clientCallback}?${modeQs}error=session_not_found`);
    }

    if ((session.user as any)?.status === "blocked") {
      console.warn("[oauth-bridge] blocked user tried google login:", session.user.email);
      await saveErrorTicket("account_blocked");
      return res.redirect(`${clientCallback}?${modeQs}error=account_blocked`);
    }

    if (ticket) {
      await getDb().collection("verification").updateOne(
        { identifier: `${TICKET_PREFIX}${ticket}` },
        {
          $set: {
            identifier: `${TICKET_PREFIX}${ticket}`,
            value: JSON.stringify({
              token: sessionToken,
              next: nextPath,
              email: session.user.email,
              name: session.user.name,
              role: (session.user as any).role || "buyer",
            }),
            expiresAt: new Date(Date.now() + TICKET_TTL_MS),
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
    }

    console.info("[oauth-bridge] success", {
      email: session.user.email,
      role: (session.user as any).role || "buyer",
      mode,
      hasTicket: Boolean(ticket),
    });

    const fragment = new URLSearchParams({ pm_token: sessionToken });
    if (nextPath) fragment.set("next", nextPath);
    if (mode) fragment.set("mode", mode);
    const cbUrl = `${clientCallback}${mode ? "?mode=popup" : ""}#${fragment.toString()}`;
    return res.redirect(302, cbUrl);
  } catch (err) {
    console.error("[oauth-bridge] error:", err);
    await saveErrorTicket("oauth_bridge_failed");
    return res.redirect(`${clientCallback}?${modeQs}error=oauth_bridge_failed`);
  }
});

/**
 * Single-use atomic ticket consumer polled by the parent Login/Register tab.
 * Works across all browsers and COOP isolation boundaries with zero third-party cookies.
 */
router.get("/oauth-ticket/:ticket", async (req: Request, res: Response) => {
  const ticket = resolveSafeTicket(req.params.ticket);
  if (!ticket) {
    return res.status(400).json({ success: false, status: "invalid" });
  }

  try {
    const col = getDb().collection("verification");
    const identifier = `${TICKET_PREFIX}${ticket}`;
    const doc = await col.findOneAndDelete({
      identifier,
      expiresAt: { $gt: new Date() },
    });

    if (!doc?.value) {
      return res.json({ success: true, status: "pending" });
    }

    const payload = JSON.parse(String(doc.value));
    if (payload.error) {
      console.info("[oauth-ticket] consumed error:", payload.error);
      return res.json({ success: true, status: "error", error: payload.error });
    }

    console.info("[oauth-ticket] consumed ok:", payload.email);
    return res.json({
      success: true,
      status: "ready",
      token: payload.token,
      next: payload.next || "",
      user: {
        email: payload.email,
        name: payload.name,
        role: payload.role || "buyer",
      },
    });
  } catch (err) {
    console.error("[oauth-ticket] poll error:", err);
    return res.status(500).json({ success: false, status: "error", error: "oauth_bridge_failed" });
  }
});

export default router;
