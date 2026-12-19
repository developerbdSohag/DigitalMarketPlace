"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Stars } from "@/components/ui/Stars";
import { StatusBadge } from "@/components/ui/Badge";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Review } from "@/types";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ data: Review[] }>("/api/v1/reviews/admin/all");
      setReviews(res.data || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleRemove = async (r: Review) => {
    const { value: moderationReason } = await Swal.fire({
      title: "Remove violating review",
      input: "textarea",
      inputLabel: "Moderation reason (required)",
      inputPlaceholder: "Explain why this review violates platform rules...",
      showCancelButton: true,
      confirmButtonColor: "#b91c1c",
      inputValidator: (v) =>
        !v || v.trim().length < 5 ? "Please enter at least 5 characters." : null,
    });
    if (!moderationReason) return;

    try {
      await apiRequest(`/api/v1/reviews/admin/${r.id}/remove`, {
        method: "PATCH",
        body: JSON.stringify({ moderationReason }),
      });
      toast.success("Review removed.");
      loadReviews();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Review Moderation"
      subtitle="Audit verified reviews and remove abusive entries with documented reasons."
    >
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center text-sm text-ink-muted">
            No customer reviews found.
          </div>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-heading text-sm font-bold text-ink">{r.productName}</p>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Reviewer: <strong className="text-ink">{r.buyerName}</strong> ·{" "}
                    {formatDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Stars rating={r.rating} size={14} />
                  {r.status === "active" && (
                    <button
                      type="button"
                      onClick={() => handleRemove(r)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-danger-soft px-2.5 text-xs font-semibold text-danger"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink">{r.comment}</p>
              {r.moderationReason && (
                <p className="mt-2 rounded-lg bg-danger-soft px-3 py-1.5 text-xs text-danger">
                  <strong>Moderation Reason:</strong> {r.moderationReason}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
