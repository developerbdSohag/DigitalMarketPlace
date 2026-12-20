"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Globe, MapPin, Calendar, Package, TrendingUp, ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { ProductCard } from "@/components/ui/ProductCard";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { apiRequest } from "@/lib/api";
import { SHOWCASE_CREATORS, SHOWCASE_PRODUCTS } from "@/lib/showcase-data";
import { formatDate } from "@/lib/utils";
import type { Product } from "@/types";

export default function SellerProfilePage() {
  const params = useParams();
  const sellerId = String(params?.id || "");
  const [seller, setSeller] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sellerId) return;
    setLoading(true);
    apiRequest<{ data: { seller: any; products: Product[] } }>(`/api/v1/users/creators/${sellerId}`)
      .then((res) => {
        setSeller(res.data.seller);
        setProducts(res.data.products || []);
      })
      .catch((err) => {
        const fallbackCreator = SHOWCASE_CREATORS.find((c) => c.id === sellerId);
        if (fallbackCreator) {
          setSeller({
            ...fallbackCreator,
            storeDescription: fallbackCreator.bio,
            joinedAt: "2026-07-01T00:00:00.000Z",
          });
          setProducts(SHOWCASE_PRODUCTS.filter((p) => p.sellerId === sellerId));
        } else {
          setError(err.message || "Creator not found.");
        }
      })
      .finally(() => setLoading(false));
  }, [sellerId]);

  return (
    <PublicShell>
      <section className="border-b border-line bg-surface">
        <div className="pm-container py-12">
          <Link
            href="/explore"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft size={14} /> Back to Marketplace
          </Link>

          {loading ? (
            <div className="h-28 animate-pulse rounded-2xl bg-surface-subtle" />
          ) : error || !seller ? (
            <div className="rounded-2xl border border-dashed border-line-strong p-10 text-center text-sm text-ink-muted">
              {error || "Creator profile could not be loaded."}
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-5">
                <img
                  src={
                    seller.image ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(seller.name)}&background=0F172A&color=fff`
                  }
                  alt={seller.name}
                  className="h-20 w-20 shrink-0 rounded-2xl border border-line object-cover sm:h-24 sm:w-24"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
                      {seller.storeName || seller.name}
                    </h1>
                    {seller.sellerVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                        <BadgeCheck size={14} /> Verified Creator
                      </span>
                    )}
                  </div>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
                    {seller.storeDescription || seller.bio || "Independent creator on PixelMart."}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-subtle">
                    {seller.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} /> {seller.location}
                      </span>
                    )}
                    {seller.website && (
                      <a
                        href={seller.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        <Globe size={13} /> Website
                      </a>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={13} /> Joined {formatDate(seller.joinedAt)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid shrink-0 grid-cols-2 gap-3">
                <div className="rounded-xl border border-line bg-canvas px-5 py-3 text-center">
                  <Package size={16} className="mx-auto text-accent" />
                  <p className="mt-1 font-mono text-xl font-bold text-ink">
                    {seller.publishedProducts}
                  </p>
                  <p className="text-[11px] text-ink-muted">Products</p>
                </div>
                <div className="rounded-xl border border-line bg-canvas px-5 py-3 text-center">
                  <TrendingUp size={16} className="mx-auto text-success" />
                  <p className="mt-1 font-mono text-xl font-bold text-ink">
                    {seller.totalSales}
                  </p>
                  <p className="text-[11px] text-ink-muted">Total Sales</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="pm-container py-12">
        <h2 className="font-heading mb-6 text-xl font-bold text-ink">
          Published Assets ({products.length})
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center text-sm text-ink-muted">
            No approved products published by this creator yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
