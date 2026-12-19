"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Stars } from "@/components/ui/Stars";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Product, Review } from "@/types";

export default function SellerReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productFilter, setProductFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ data: Product[] }>("/api/v1/products/seller/my-products?limit=50")
      .then((res) => setProducts(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ data: Review[] }>(
      `/api/v1/reviews/seller/received?productId=${encodeURIComponent(productFilter)}&rating=${ratingFilter}`
    )
      .then((res) => setReviews(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [productFilter, ratingFilter]);

  return (
    <DashboardShell
      role="seller"
      title="Customer Reviews"
      subtitle="Read-only verified feedback for your products. Filter by product or rating."
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="h-10 rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
        >
          <option value="all">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="h-10 rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
        >
          <option value="all">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center text-sm text-ink-muted">
            No matching customer reviews found.
          </div>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-heading text-sm font-bold text-ink">{r.productName}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    by <strong className="text-ink">{r.buyerName}</strong> ·{" "}
                    {formatDate(r.createdAt)}
                  </p>
                </div>
                <Stars rating={r.rating} size={15} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink">{r.comment}</p>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
