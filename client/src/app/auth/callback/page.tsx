"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { fetchJwtToken, setStoredToken } from "@/lib/auth-client";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/utils";
import { mapOAuthError } from "@/lib/google-oauth";

function OAuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Completing Google sign-in…");

  useEffect(() => {
    let active = true;

    const run = async () => {
      const errorCode = searchParams.get("error");
      const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
      const hashParams = new URLSearchParams(hash);
      const token = hashParams.get("pm_token");
      const nextPath = hashParams.get("next") || "";

      // Wipe token fragment immediately from address bar
      if (typeof window !== "undefined" && hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }

      const isPopup =
        typeof window !== "undefined" && Boolean(window.opener && !window.opener.closed);

      if (errorCode) {
        const msg = mapOAuthError(errorCode);
        if (isPopup) {
          window.opener.postMessage(
            { type: "PIXELMART_OAUTH_ERROR", error: errorCode },
            window.location.origin
          );
          window.close();
          return;
        }
        if (active) {
          setStatus("error");
          setMessage(msg);
          toast.error(msg);
          window.setTimeout(() => router.replace("/login"), 2000);
        }
        return;
      }

      if (!token) {
        const msg = "No authentication token received from Google.";
        if (isPopup) {
          window.opener.postMessage(
            { type: "PIXELMART_OAUTH_ERROR", error: "session_not_found" },
            window.location.origin
          );
          window.close();
          return;
        }
        if (active) {
          setStatus("error");
          setMessage(msg);
          toast.error(msg);
          window.setTimeout(() => router.replace("/login"), 2000);
        }
        return;
      }

      // If running inside the centered popup, hand the token cleanly to the parent tab & close
      if (isPopup) {
        setStatus("success");
        setMessage("Signed in! Returning to PixelMart…");
        window.opener.postMessage(
          { type: "PIXELMART_OAUTH_SUCCESS", token, next: nextPath },
          window.location.origin
        );
        window.setTimeout(() => window.close(), 120);
        return;
      }

      // Same-tab fallback (if browser blocked popups)
      try {
        setStoredToken(token);
        await fetchJwtToken();
        const profile = await refreshUser();
        if (!profile) {
          throw new Error("Could not load your Google profile.");
        }
        if (active) {
          setStatus("success");
          setMessage(`Welcome to PixelMart, ${profile.name}!`);
          toast.success(`Welcome, ${profile.name}!`);
          const destination =
            nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
              ? nextPath
              : getDashboardPath(profile.role);
          router.replace(destination);
        }
      } catch (err: any) {
        if (active) {
          setStatus("error");
          setMessage(err?.message || "Failed to finalize Google sign-in.");
          toast.error(err?.message || "Failed to finalize Google sign-in.");
          window.setTimeout(() => router.replace("/login"), 2000);
        }
      }
    };

    run();
    return () => {
      active = false;
    };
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
            ? "Authentication Complete"
            : "Sign-In Interrupted"}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">{message}</p>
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
