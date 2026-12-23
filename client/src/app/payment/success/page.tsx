"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Download, Loader2, AlertCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/layout/PublicShell";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiRequest, downloadProtectedProduct } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import type { Order } from "@/types";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const gateway = (searchParams.get("gateway") || "").toLowerCase();
  const sessionId = searchParams.get("session_id") || "";
  const orderId = searchParams.get("order_id") || "";
  const { loading: authLoading, isAuthenticated } = useAuth();
  const { clearCart } = useCart();

  const [status, setStatus] = useState<"verifying" | "paid" | "error">("verifying");
  const [message, setMessage] = useState("Verifying your payment securely...");
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!orderId) {
      setStatus("error");
      setMessage("Missing order reference.");
      return;
    }
    if (!isAuthenticated) {
      setStatus("error");
      setMessage("Please sign in to verify and access your purchased order.");
      return;
    }

    let active = true;
    const verifyPromise =
      gateway === "sslcommerz" || !sessionId
        ? apiRequest<{ success: boolean; status: string; message: string; data?: Order }>(
            `/api/v1/payments/sslcommerz/verify?orderId=${encodeURIComponent(orderId)}`
          )
        : apiRequest<{ success: boolean; status: string; message: string; data?: Order }>(
            "/api/v1/payments/stripe/verify",
            {
              method: "POST",
              body: JSON.stringify({ sessionId, orderId }),
            }
          );

    verifyPromise
      .then((res) => {
        if (!active) return;
        if (res.status === "paid" && res.data) {
          setStatus("paid");
          setOrder(res.data);
          setMessage(res.message);
          clearCart();
        } else {
          setStatus("error");
          setMessage(res.message || "Payment has not been finalized yet.");
        }
      })
      .catch((err) => {
        if (!active) return;
        setStatus("error");
        setMessage(err.message || "Unable to verify payment.");
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, gateway, sessionId, orderId, clearCart]);

  return (
    <PublicShell>
      <section className="pm-container max-w-2xl py-16">
        <div className="rounded-3xl border border-line bg-surface p-8 text-center sm:p-10">
          {status === "verifying" && (
            <>
              <Loader2 size={42} className="mx-auto animate-spin text-accent" />
              <h1 className="font-heading mt-5 text-2xl font-bold text-ink">
                Verifying Payment...
              </h1>
              <p className="mt-2 text-sm text-ink-muted">{message}</p>
            </>
          )}

          {status === "paid" && order && (
            <>
              <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success">
                <CheckCircle2 size={36} />
              </span>
              <h1 className="font-heading mt-5 text-2xl font-bold text-ink sm:text-3xl">
                Payment Successful!
              </h1>
              <p className="mt-2 text-sm text-ink-muted">{message}</p>

              <div className="mt-6 rounded-2xl border border-line bg-canvas p-5 text-left text-xs">
                <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-3">
                  <span className="text-ink-muted">
                    Order ID: <strong className="font-mono text-ink">{order.orderId}</strong>
                  </span>
                  <span className="text-ink-muted">
                    Gateway:{" "}
                    <strong className="font-mono uppercase text-accent">
                      {order.paymentGateway}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Total Paid:{" "}
                    <strong className="font-mono text-success">
                      {formatCurrency(order.finalAmount)}
                    </strong>
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {order.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {item.fileType} · {item.fileSize}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await downloadProtectedProduct(
                              item.productId,
                              `${item.productName}.txt`
                            );
                            toast.success("Download started!");
                          } catch (err: any) {
                            toast.error(err.message || "Download failed.");
                          }
                        }}
                        className="pm-neu-btn-active inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold"
                      >
                        <Download size={13} /> Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/dashboard/buyer/purchases"
                  className="pm-neu-btn-active inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold"
                >
                  View My Purchases <ArrowRight size={14} />
                </Link>
                <Link
                  href="/explore"
                  className="pm-neu-btn inline-flex h-10 items-center rounded-full px-5 text-xs font-semibold"
                >
                  Continue Exploring
                </Link>
              </div>
            </>
          )}

          {status === "error" && (
            <>
              <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft text-danger">
                <AlertCircle size={36} />
              </span>
              <h1 className="font-heading mt-5 text-2xl font-bold text-ink">
                Verification Issue
              </h1>
              <p className="mt-2 text-sm text-ink-muted">{message}</p>
              <div className="mt-7 flex justify-center gap-3">
                <Link
                  href="/dashboard/buyer/purchases"
                  className="pm-neu-btn-active inline-flex h-10 items-center rounded-full px-5 text-xs font-semibold"
                >
                  My Purchases
                </Link>
                <Link
                  href="/login"
                  className="pm-neu-btn inline-flex h-10 items-center rounded-full px-5 text-xs font-semibold"
                >
                  Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </PublicShell>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Verifying payment...
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
