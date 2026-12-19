"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Pencil, Trash2, Star, Plus } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Stars } from "@/components/ui/Stars";
import { Button } from "@/components/ui/Button";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Order, Review } from "@/types";

export default function BuyerReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [eligibleProducts, setEligibleProducts] = useState<{ productId: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProductId, setSelectedProductId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [revRes, ordRes] = await Promise.all([
        apiRequest<{ data: Review[] }>("/api/v1/reviews/my-reviews"),
        apiRequest<{ data: Order[] }>("/api/v1/orders/my-orders"),
      ]);
      const myReviews = revRes.data || [];
      setReviews(myReviews);

      const reviewedIds = new Set(myReviews.map((r) => r.productId));
      const purchasedMap = new Map<string, string>();
      for (const order of ordRes.data || []) {
        if (order.paymentStatus !== "paid") continue;
        for (const item of order.items || []) {
          if (!reviewedIds.has(item.productId)) {
            purchasedMap.set(item.productId, item.productName);
          }
        }
      }
      setEligibleProducts(
        Array.from(purchasedMap.entries()).map(([productId, name]) => ({ productId, name }))
      );
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId && !selectedProductId) {
      toast.error("Please select a purchased product to review.");
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/api/v1/reviews/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({ rating, comment: comment.trim() }),
        });
        toast.success("Review updated.");
      } else {
        await apiRequest("/api/v1/reviews", {
          method: "POST",
          body: JSON.stringify({ productId: selectedProductId, rating, comment: comment.trim() }),
        });
        toast.success("Review published!");
      }
      setEditingId(null);
      setSelectedProductId("");
      setComment("");
      setRating(5);
      await loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await Swal.fire({
      title: "Delete review?",
      text: "Your rating will be removed from this product.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b91c1c",
      confirmButtonText: "Delete",
    });
    if (!res.isConfirmed) return;
    try {
      await apiRequest(`/api/v1/reviews/${id}`, { method: "DELETE" });
      toast.success("Review deleted.");
      await loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      role="buyer"
      title="My Reviews"
      subtitle="Share feedback on your verified purchases, edit, or delete your reviews."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-2xl border border-line bg-surface p-6 lg:col-span-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-heading flex items-center gap-2 text-base font-bold text-ink">
              <Plus size={16} className="text-accent" />
              {editingId ? "Edit Review" : "Write a Review"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setComment("");
                  setRating(5);
                }}
                className="cursor-pointer text-xs text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
            )}
          </div>

          {!editingId && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Purchased Product
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3 text-xs focus:border-accent focus:outline-none"
              >
                <option value="">Select eligible product...</option>
                {eligibleProducts.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.name}
                  </option>
                ))}
              </select>
              {eligibleProducts.length === 0 && (
                <p className="mt-1.5 text-[11px] text-ink-subtle">
                  All your paid purchases have already been reviewed (or purchase a product first).
                </p>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Rating</label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  className="cursor-pointer p-0.5"
                >
                  <Star
                    size={22}
                    className={
                      s <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "fill-transparent text-zinc-300"
                    }
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Comment</label>
            <textarea
              required
              minLength={8}
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write honest feedback about quality, docs, and usability..."
              className="w-full rounded-xl border border-line-strong bg-canvas p-3 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <Button
            type="submit"
            loading={saving}
            disabled={!editingId && eligibleProducts.length === 0}
            className="w-full"
          >
            {editingId ? "Update Review" : "Submit Review"}
          </Button>
        </form>

        {/* List */}
        <div className="space-y-4 lg:col-span-8">
          {loading ? (
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
              Loading reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center text-sm text-ink-muted">
              You have not submitted any reviews yet.
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/products/${rev.productId}`}
                      className="font-heading text-base font-bold text-ink hover:text-accent"
                    >
                      {rev.productName}
                    </Link>
                    <div className="mt-1 flex items-center gap-2">
                      <Stars rating={rev.rating} size={14} />
                      <span className="text-xs text-ink-subtle">
                        {formatDate(rev.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(rev.id);
                        setRating(rev.rating);
                        setComment(rev.comment);
                      }}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink-muted hover:text-accent"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rev.id)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink-muted hover:text-danger"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink">{rev.comment}</p>
                {rev.status === "removed" && (
                  <p className="mt-2 rounded-lg bg-danger-soft px-3 py-1.5 text-xs text-danger">
                    Removed by Admin: {rev.moderationReason}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
