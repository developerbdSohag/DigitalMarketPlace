"use client";

import React, { useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Ban, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";

function CancelledContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (orderId && isAuthenticated) {
      apiRequest("/api/v1/payments/stripe/cancel", {
        method: "POST",
        body: JSON.stringify({ orderId }),
      }).catch(() => {});
    }
  }, [orderId, isAuthenticated]);

  return (
    <PublicShell>
      <section className="pm-container max-w-lg py-20">
        <div className="rounded-3xl border border-line bg-surface p-10 text-center">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-warning-soft text-warning">
            <Ban size={34} />
          </span>
          <h1 className="font-heading mt-5 text-2xl font-bold text-ink">Payment Cancelled</h1>
          <p className="mt-2 text-sm text-ink-muted">
            You cancelled the checkout session{orderId ? ` for order ${orderId}` : ""}. Your cart
            items are still saved if you decide to complete your purchase later.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/checkout"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
            >
              Return to Checkout <ArrowRight size={14} />
            </Link>
            <Link
              href="/explore"
              className="inline-flex h-10 items-center rounded-xl border border-line-strong px-5 text-xs font-semibold text-ink hover:bg-surface-subtle"
            >
              Explore Products
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

export default function PaymentCancelledPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading...
        </div>
      }
    >
      <CancelledContent />
    </Suspense>
  );
}
