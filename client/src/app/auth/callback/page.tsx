"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { fetchJwtToken, setStoredToken } from "@/lib/auth-client";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/utils";
import {
  OAUTH_CHANNEL_NAME,
  OAUTH_STORAGE_KEY,
  mapOAuthError,
} from "@/lib/google-oauth";

function notifyParentWindow(payload: Record<string, any>) {
  // 1. Direct opener postMessage (when COOP did not clear window.opener)
  try {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(payload, window.location.origin);
    }
  } catch {
    // ignore
  }

  // 2. BroadcastChannel (works even when Google COOP clears window.opener)
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(OAUTH_CHANNEL_NAME);
      ch.postMessage(payload);
      window.setTimeout(() => ch.close(), 150);
    }
  } catch {
    // ignore
  }

  // 3. localStorage event (fallback for all same-origin tabs)
  try {
    window.localStorage.setItem(
      OAUTH_STORAGE_KEY,
      JSON.stringify({ ...payload, ts: Date.now() })
    );
  } catch {
    // ignore
  }
}

function OAuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const ranRef = useRef(false);
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Completing Google sign-in…");

  useEffect(() => {
    // Guard against React Strict Mode / re-render running after hash is cleared
    if (ranRef.current) return;
    ranRef.current = true;

    const run = async () => {
      const errorCode = searchParams.get("error");
      const modeParam = searchParams.get("mode");
      const rawHash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
      const hashParams = new URLSearchParams(rawHash);

      const token = hashParams.get("pm_token") || searchParams.get("pm_token");
      const nextPath = hashParams.get("next") || searchParams.get("next") || "";
      const hashMode = hashParams.get("mode") || "";

      const isPopup =
        modeParam === "popup" ||
        hashMode === "popup" ||
        (typeof window !== "undefined" && Boolean(window.opener && !window.opener.closed));

      // Clear token from URL only AFTER extracting it
      if (typeof window !== "undefined" && rawHash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }

      if (errorCode) {
        const msg = mapOAuthError(errorCode);
        if (isPopup) {
          setStatus("error");
          setMessage(msg);
          notifyParentWindow({ type: "PIXELMART_OAUTH_ERROR", error: errorCode });
          window.setTimeout(() => window.close(), 250);
          return;
        }
        setStatus("error");
        setMessage(msg);
        toast.error(msg);
        window.setTimeout(() => router.replace("/login"), 2000);
        return;
      }

      if (!token) {
        const msg = "No authentication token received from Google.";
        if (isPopup) {
          setStatus("error");
          setMessage(msg);
          notifyParentWindow({ type: "PIXELMART_OAUTH_ERROR", error: "session_not_found" });
          window.setTimeout(() => window.close(), 400);
          return;
        }
        setStatus("error");
        setMessage(msg);
        toast.error(msg);
        window.setTimeout(() => router.replace("/login"), 2000);
        return;
      }

      // Save token right away on shared origin so both popup and parent have it
      setStoredToken(token);

      if (isPopup) {
        setStatus("success");
        setMessage("Signed in! Returning to PixelMart…");
        notifyParentWindow({
          type: "PIXELMART_OAUTH_SUCCESS",
          token,
          next: nextPath,
        });
        window.setTimeout(() => {
          window.close();
        }, 200);
        return;
      }

      // Full-tab fallback flow
      try {
        await fetchJwtToken();
        const profile = await refreshUser();
        if (!profile) {
          throw new Error("Could not load your Google profile.");
        }
        setStatus("success");
        setMessage(`Welcome to PixelMart, ${profile.name}!`);
        toast.success(`Welcome, ${profile.name}!`);
        const destination =
          nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
            ? nextPath
            : getDashboardPath(profile.role);
        router.replace(destination);
      } catch (err: any) {
        const msg = err?.message || "Failed to finalize Google sign-in.";
        setStatus("error");
        setMessage(msg);
        toast.error(msg);
        window.setTimeout(() => router.replace("/login"), 2000);
      }
    };

    run();
  }, [router, searchParams, refreshUser]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b1120] p-6 text-slate-100">
      <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#0f172a]/90 p-8 text-center shadow-2xl backdrop-blur-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25">
          {status === "loading" && <Loader2 size={24} className="animate-spin" />}
          {status === "success" && <CheckCircle2 size={24} className="text-emerald-400" />}
          {status === "error" && <AlertCircle size={24} className="text-red-400" />}
        </div>
        <h1 className="font-heading text-lg font-bold text-white">
          {status === "loading"
            ? "Connecting Google Account"
            : status === "success"
            ? "Signed In Successfully"
            : "Sign-In Interrupted"}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">{message}</p>
        {status !== "loading" && (
          <Link
            href={status === "success" ? "/dashboard/buyer" : "/login"}
            className="mt-5 inline-flex h-9 items-center justify-center rounded-full bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            {status === "success" ? "Continue to Dashboard" : "Back to Sign In"}
          </Link>
        )}
      </div>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0b1120] text-sm text-slate-300">
          Completing sign-in…
        </div>
      }
    >
      <OAuthCallbackInner />
    </Suspense>
  );
}
