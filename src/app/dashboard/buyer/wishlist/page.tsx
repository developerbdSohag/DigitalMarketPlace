"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiRequest } from "@/lib/api";
import { formatCurrency, getEffectivePrice } from "@/lib/utils";
import type { Product } from "@/types";

export default function BuyerWishlistPage() {
  const { user, toggleWishlist } = useAuth();
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ data: Product[] }>("/api/v1/users/me/wishlist")
      .then((res) => setProducts(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.wishlist?.length]);

  return (
    <DashboardShell
      role="buyer"
      title="Saved Wishlist"
      subtitle="Keep track of digital assets you plan to purchase later."
    >
      {loading ? (
        <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
          Loading wishlist...
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-14 text-center">
          <Heart size={30} className="mx-auto text-ink-subtle" />
          <h2 className="font-heading mt-3 text-lg font-bold text-ink">Your wishlist is empty</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Click the heart icon on any approved product to save it here.
          </p>
          <Link
            href="/explore"
            className="mt-5 inline-flex h-10 items-center rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => {
            const eff = getEffectivePrice(p.price, p.discountPrice);
            return (
              <div
                key={p.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <Link href={`/products/${p.id}`} className="aspect-[16/10] overflow-hidden">
                  <img
                    src={p.thumbnail}
                    alt={p.name}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                    {p.categoryName || p.category}
                  </span>
                  <Link href={`/products/${p.id}`}>
                    <h3 className="font-heading mt-1 truncate text-base font-bold text-ink hover:text-accent">
                      {p.name}
                    </h3>
                  </Link>
                  <p className="mt-2 font-mono text-base font-bold text-ink">
                    {formatCurrency(eff)}
                  </p>
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => addItem(p)}
                      className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-ink text-xs font-semibold text-white hover:bg-accent"
                    >
                      <ShoppingBag size={13} /> Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(p.id)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-danger"
                      title="Remove from wishlist"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
