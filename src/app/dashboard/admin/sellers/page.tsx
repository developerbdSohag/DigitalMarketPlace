"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CheckCircle2, XCircle, BadgeCheck, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { UserProfile } from "@/types";

export default function AdminSellersPage() {
  const [records, setRecords] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ data: UserProfile[] }>(
        "/api/v1/users/admin/seller-applications"
      );
      setRecords(res.data || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApplication = async (userId: string, decision: "approved" | "rejected") => {
    let rejectionReason = "";
    if (decision === "rejected") {
      const { value } = await Swal.fire({
        title: "Reject seller application",
        input: "textarea",
        inputLabel: "Reason (required)",
        inputPlaceholder: "Explain what the applicant should improve...",
        showCancelButton: true,
        confirmButtonColor: "#b91c1c",
        inputValidator: (v) => (!v || v.trim().length < 5 ? "Minimum 5 characters required." : null),
      });
      if (!value) return;
      rejectionReason = value;
    }

    try {
      const res = await apiRequest<{ message: string }>(
        `/api/v1/users/admin/seller-applications/${userId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ decision, rejectionReason }),
        }
      );
      toast.success(res.message);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleVerification = async (userId: string, decision: "verified" | "rejected") => {
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/v1/users/admin/seller-verification/${userId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ decision }),
        }
      );
      toast.success(res.message);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Seller Applications & Verification"
      subtitle="Approve creators to automatically upgrade their role from Buyer to Seller."
    >
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
            Loading applications...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center text-sm text-ink-muted">
            No seller applications or verification requests yet.
          </div>
        ) : (
          records.map((u) => (
            <div key={u.id} className="rounded-2xl border border-line bg-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-bold text-ink">
                      {u.sellerApplication?.storeName || u.storeName || u.name}
                    </h3>
                    {u.sellerVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                        <BadgeCheck size={12} /> Verified
                      </span>
                    )}
                    {u.sellerApplication?.status && (
                      <StatusBadge status={u.sellerApplication.status} />
                    )}
                  </div>
                  <p className="text-xs text-ink-muted">
                    Applicant: <strong className="text-ink">{u.name}</strong> ({u.email}) · Role:{" "}
                    <span className="capitalize">{u.role}</span>
                  </p>
                  {u.sellerApplication && (
                    <>
                      <p className="mt-2 max-w-2xl text-sm text-ink">
                        {u.sellerApplication.storeDescription}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-ink-subtle">
                        {u.sellerApplication.specialty && (
                          <span>Specialty: {u.sellerApplication.specialty}</span>
                        )}
                        {u.sellerApplication.country && (
                          <span>Country: {u.sellerApplication.country}</span>
                        )}
                        <span>Submitted: {formatDate(u.sellerApplication.submittedAt)}</span>
                        {u.sellerApplication.portfolioUrl && (
                          <a
                            href={u.sellerApplication.portfolioUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-accent hover:underline"
                          >
                            Portfolio <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {u.sellerApplication?.status === "pending" && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApplication(u.id, "approved")}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-success px-3.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 size={14} /> Approve Seller
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplication(u.id, "rejected")}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-danger px-3.5 text-xs font-semibold text-white hover:bg-red-800"
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </>
                  )}
                  {u.sellerVerification?.status === "pending" && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleVerification(u.id, "verified")}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3.5 text-xs font-semibold text-white hover:bg-accent-hover"
                      >
                        <BadgeCheck size={14} /> Grant Verified Badge
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVerification(u.id, "rejected")}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong px-3 text-xs font-semibold text-danger"
                      >
                        Deny Badge
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
