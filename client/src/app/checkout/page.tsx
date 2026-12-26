"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShoppingBag,
  Trash2,
  Tag,
  Lock,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/layout/PublicShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiRequest } from "@/lib/api";
import { formatCurrency, getEffectivePrice } from "@/lib/utils";
import type { Product } from "@/types";

interface GatewaysInfo {
  sslcommerz: boolean;
  sslcommerzMode: "sandbox" | "live";
  sslcommerzCurrency: string;
  usdToBdtRate: number;
  stripe: boolean;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buyId = searchParams.get("buy");
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { items, subtotal, removeItem, addItem } = useCart();

  const [gateway, setGateway] = useState<"sslcommerz" | "stripe">("sslcommerz");
  const [gatewaysLoaded, setGatewaysLoaded] = useState(false);
  const [gatewaysInfo, setGatewaysInfo] = useState<GatewaysInfo>({
    sslcommerz: true,
    sslcommerzMode: "sandbox",
    sslcommerzCurrency: "BDT",
    usdToBdtRate: 120,
    stripe: false,
  });

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    description?: string;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  // Discover active payment gateways from backend
  useEffect(() => {
    apiRequest<{ data: GatewaysInfo }>("/api/v1/payments/gateways")
      .then((res) => {
        if (res.data) {
          setGatewaysInfo(res.data);
          if (res.data.sslcommerz) setGateway("sslcommerz");
          else if (res.data.stripe) setGateway("stripe");
        }
      })
      .catch(() => {})
      .finally(() => setGatewaysLoaded(true));
  }, []);

  // If redirected from Buy Now (?buy=<productId>), load that product into cart automatically
  useEffect(() => {
    if (!buyId || items.some((i) => i.productId === buyId)) return;
    apiRequest<{ data: Product }>(`/api/v1/products/${buyId}`)
      .then((res) => addItem(res.data))
      .catch(() => {});
  }, [buyId, addItem, items]);

  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;
  const finalAmount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
  const bdtAmount = Math.max(Math.round(finalAmount * gatewaysInfo.usdToBdtRate), 10);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info("Please log in to validate a coupon code.");
      router.push("/login?redirect=/checkout");
      return;
    }
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    try {
      const res = await apiRequest<{
        data: { code: string; discount: number; description?: string };
      }>("/api/v1/categories/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code, subtotal }),
      });
      setAppliedCoupon(res.data);
      toast.success(`Coupon ${res.data.code} applied!`);
    } catch (err: any) {
      setAppliedCoupon(null);
      toast.error(err.message || "Invalid coupon code.");
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      toast.info("Please sign in to proceed to payment.");
      router.push("/login?redirect=/checkout");
      return;
    }
    if (items.length === 0) return;

    setCheckingOut(true);
    try {
      const endpoint =
        gateway === "sslcommerz"
          ? "/api/v1/payments/sslcommerz/init"
          : "/api/v1/payments/stripe/create-session";

      const res = await apiRequest<{
        data: { url: string; orderId: string };
      }>(endpoint, {
        method: "POST",
        body: JSON.stringify({
          productIds: items.map((i) => i.productId),
          couponCode: appliedCoupon?.code || undefined,
        }),
      });

      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        toast.error("Could not initialize payment gateway URL.");
      }
    } catch (err: any) {
      toast.error(err.message || "Unable to initiate payment.");
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <PublicShell>
      <section className="pm-container py-12">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">Checkout</p>
          <h1 className="font-heading mt-1.5 text-3xl font-bold text-ink">
            Your Cart & Order Summary
          </h1>
        </div>

        {authLoading ? (
          <div className="rounded-2xl border border-line bg-surface px-6 py-18 text-center text-sm text-ink-muted">
            Loading your private cart...
          </div>
        ) : !isAuthenticated ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-18 text-center">
            <Lock size={30} className="mx-auto text-accent" />
            <h2 className="font-heading mt-4 text-lg font-bold text-ink">
              Sign in to view your private cart
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              Saved carts are strictly private to each account. Log in to access your selected
              digital assets and complete checkout.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/login?redirect=/checkout"
                className="pm-neu-btn-active inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold"
              >
                Sign In <ArrowRight size={14} />
              </Link>
              <Link
                href="/explore"
                className="pm-neu-btn inline-flex h-10 items-center rounded-full px-5 text-xs font-semibold"
              >
                Explore Products
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-18 text-center">
            <ShoppingBag size={30} className="mx-auto text-ink-subtle" />
            <h2 className="font-heading mt-4 text-lg font-bold text-ink">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              Browse approved templates, UI kits, code starters, and creative assets to add them to
              your cart.
            </p>
            <Link
              href="/explore"
              className="pm-neu-btn-active mt-6 inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold"
            >
              Explore Products <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Items */}
            <div className="space-y-4 lg:col-span-7">
              {items.map((item) => {
                const eff = getEffectivePrice(item.price, item.discountPrice);
                return (
                  <div
                    key={item.productId}
                    className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/products/${item.productId}`}
                      className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-surface-subtle sm:w-36"
                    >
                      <img
                        src={item.thumbnail}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                        {item.category}
                      </span>
                      <Link href={`/products/${item.productId}`}>
                        <h3 className="font-heading truncate text-base font-bold text-ink hover:text-accent">
                          {item.name}
                        </h3>
                      </Link>
                      <p className="mt-1 text-xs text-ink-muted">
                        by {item.sellerName} · <span className="font-mono">{item.fileType}</span> (
                        {item.fileSize})
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div className="text-right">
                        <p className="font-mono text-base font-bold text-ink">
                          {formatCurrency(eff)}
                        </p>
                        {eff < item.price && (
                          <p className="font-mono text-xs text-ink-subtle line-through">
                            {formatCurrency(item.price)}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeItem(item.productId);
                          setAppliedCoupon(null);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-ink-muted hover:text-danger"
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Payment Gateway Selector — only shows active configured gateways */}
              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold text-ink">
                    {gatewaysInfo.sslcommerz && gatewaysInfo.stripe
                      ? "Select Payment Method"
                      : "Payment Method"}
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                    <ShieldCheck size={13} /> Backend Verified
                  </span>
                </div>

                {!gatewaysLoaded ? (
                  <div className="h-20 animate-pulse rounded-2xl bg-surface-subtle" />
                ) : (
                  <div
                    className={`grid grid-cols-1 gap-3 ${
                      gatewaysInfo.sslcommerz && gatewaysInfo.stripe ? "sm:grid-cols-2" : ""
                    }`}
                  >
                    {gatewaysInfo.sslcommerz && (
                      <button
                        type="button"
                        onClick={() => setGateway("sslcommerz")}
                        className={`flex cursor-pointer flex-col items-start rounded-2xl border-2 p-4 text-left transition-all ${
                          gateway === "sslcommerz"
                            ? "border-accent bg-accent-soft/60 shadow-xs"
                            : "border-line bg-canvas hover:border-line-strong"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-ink">
                            <Smartphone size={16} className="text-accent" />
                            SSLCommerz
                          </span>
                          <Badge tone="success">
                            {gatewaysInfo.sslcommerzMode === "live" ? "active" : "sandbox active"}
                          </Badge>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                          Pay securely using bKash, Nagad, Rocket, Visa, Mastercard, or local
                          mobile/internet banking.
                        </p>
                      </button>
                    )}

                    {gatewaysInfo.stripe && (
                      <button
                        type="button"
                        onClick={() => setGateway("stripe")}
                        className={`flex cursor-pointer flex-col items-start rounded-2xl border-2 p-4 text-left transition-all ${
                          gateway === "stripe"
                            ? "border-accent bg-accent-soft/60 shadow-xs"
                            : "border-line bg-canvas hover:border-line-strong"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-ink">
                            <CreditCard size={16} className="text-violet-500" />
                            Stripe
                          </span>
                          <Badge tone="success">active</Badge>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                          International credit & debit cards in USD.
                        </p>
                      </button>
                    )}

                    {!gatewaysInfo.sslcommerz && !gatewaysInfo.stripe && (
                      <p className="rounded-xl bg-warning-soft p-3.5 text-xs text-warning">
                        No payment gateway is configured on the server yet. Please contact the
                        administrator.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-22 space-y-5 rounded-2xl border border-line bg-surface p-6">
                <h2 className="font-heading text-lg font-bold text-ink">Order Summary</h2>

                {/* Coupon */}
                <form onSubmit={handleApplyCoupon} className="space-y-2">
                  <label className="block text-xs font-semibold text-ink-muted">
                    Coupon Code (optional)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag
                        size={14}
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle"
                      />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="e.g., WELCOME15"
                        className="h-10 w-full rounded-full border border-line-strong bg-canvas pr-3 pl-9 font-mono text-xs uppercase text-ink focus:border-accent focus:outline-none"
                      />
                    </div>
                    <Button
                      type="submit"
                      variant="outline"
                      size="md"
                      loading={validatingCoupon}
                    >
                      Apply
                    </Button>
                  </div>
                  {appliedCoupon && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-success">
                      <CheckCircle2 size={13} />
                      <span>
                        <strong>{appliedCoupon.code}</strong> applied — saving{" "}
                        {formatCurrency(appliedCoupon.discount)}
                      </span>
                    </p>
                  )}
                </form>

                {/* Totals */}
                <div className="space-y-2.5 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between text-ink-muted">
                    <span>Subtotal ({items.length} items)</span>
                    <span className="font-mono text-ink">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>Applicable Discount</span>
                    <span className="font-mono text-success">
                      -{formatCurrency(discountAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
                    <span>Final Amount</span>
                    <div className="text-right">
                      <span className="font-mono text-xl">{formatCurrency(finalAmount)}</span>
                      {gateway === "sslcommerz" && gatewaysInfo.sslcommerzCurrency === "BDT" && (
                        <p className="font-mono text-[11px] font-medium text-ink-muted">
                          ≈ ৳{bdtAmount.toLocaleString("en-US")} BDT
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {!authLoading && !isAuthenticated ? (
                  <Link
                    href="/login?redirect=/checkout"
                    className="pm-neu-btn-active inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold"
                  >
                    <Lock size={15} />
                    Sign In to Pay
                  </Link>
                ) : (
                  <Button
                    type="button"
                    size="lg"
                    loading={checkingOut}
                    onClick={handleCheckout}
                    className="w-full"
                  >
                    <Lock size={15} />
                    {gateway === "sslcommerz"
                      ? gatewaysInfo.sslcommerzCurrency === "BDT"
                        ? `Pay ৳${bdtAmount.toLocaleString("en-US")} with SSLCommerz`
                        : `Pay ${formatCurrency(finalAmount)} with SSLCommerz`
                      : `Pay ${formatCurrency(finalAmount)} with Stripe`}
                  </Button>
                )}

                <div className="flex items-center gap-2 rounded-xl bg-canvas p-3 text-xs text-ink-muted">
                  <ShieldCheck size={16} className="shrink-0 text-success" />
                  <span>
                    All totals, coupons, and transaction validations are verified strictly by our
                    Express backend.
                  </span>
                </div>

                {user && (
                  <p className="text-center text-[11px] text-ink-subtle">
                    Purchasing as <strong className="text-ink">{user.email}</strong>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </PublicShell>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
