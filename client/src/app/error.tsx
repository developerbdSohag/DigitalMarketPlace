"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[PixelMart Route Error]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-16 text-center">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-10 shadow-sm">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertTriangle size={28} />
        </span>
        <h1 className="font-heading mt-5 text-2xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          An unexpected error occurred while loading this page. Try again or return to the
          marketplace home page.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
          >
            <RotateCcw size={14} /> Try Again
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong px-5 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <Home size={14} /> Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
