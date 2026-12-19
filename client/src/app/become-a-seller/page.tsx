"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Store, CheckCircle2, Clock, XCircle, ArrowRight, ShieldCheck, Percent, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { PublicShell } from "@/components/layout/PublicShell";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export default function BecomeASellerPage() {
  const { user, loading, isAuthenticated, refreshUser } = useAuth();
  const [storeName, setStoreName] = useState(user?.sellerApplication?.storeName || "");
  const [storeDescription, setStoreDescription] = useState(
    user?.sellerApplication?.storeDescription || ""
  );
  const [portfolioUrl, setPortfolioUrl] = useState(user?.sellerApplication?.portfolioUrl || "");
  const [specialty, setSpecialty] = useState(user?.sellerApplication?.specialty || "");
  const [country, setCountry] = useState(user?.sellerApplication?.country || "");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (storeName.trim().length < 3) {
      toast.error("Store name must be at least 3 characters.");
      return;
    }
    if (storeDescription.trim().length < 20) {
      toast.error("Store description must be at least 20 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest("/api/v1/users/seller-application", {
        method: "POST",
        body: JSON.stringify({
          storeName: storeName.trim(),
          storeDescription: storeDescription.trim(),
          portfolioUrl: portfolioUrl.trim(),
          specialty: specialty.trim(),
          country: country.trim(),
        }),
      });
      await refreshUser();
      await Swal.fire({
        title: "Application Submitted!",
        text: "Our moderation team will review your creator store application shortly.",
        icon: "success",
        confirmButtonColor: "#1D4ED8",
      });
    } catch (err: any) {
      toast.error(err.message || "Could not submit seller application.");
    } finally {
      setSubmitting(false);
    }
  };

  const app = user?.sellerApplication;

  return (
    <PublicShell>
      <section className="border-b border-line bg-surface">
        <div className="pm-container py-14 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-semibold text-accent">
            <Store size={14} /> Creator Program
          </span>
          <h1 className="font-heading mx-auto mt-4 max-w-2xl text-3xl font-bold text-ink sm:text-4xl">
            Turn your digital craft into recurring revenue
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
            Publish website templates, UI kits, code starters, illustrations, and e-books to
            builders worldwide while keeping 90% of every verified sale.
          </p>

          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { icon: Percent, title: "90% Creator Share", desc: "Simple 10% platform fee, zero listing costs." },
              { icon: BarChart3, title: "Real-Time Analytics", desc: "Live revenue, ratings, and best-seller charts." },
              { icon: ShieldCheck, title: "Protected Downloads", desc: "Files stored privately, licensed only to paid buyers." },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="rounded-2xl border border-line bg-canvas p-5 text-left">
                  <Icon size={18} className="text-accent" />
                  <h3 className="font-heading mt-3 text-sm font-bold text-ink">{b.title}</h3>
                  <p className="mt-1 text-xs text-ink-muted">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pm-container max-w-2xl py-14">
        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl bg-surface" />
        ) : !isAuthenticated ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <Store size={30} className="mx-auto text-accent" />
            <h2 className="font-heading mt-4 text-xl font-bold text-ink">
              Sign in to submit a seller application
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              Only logged-in Buyers can apply to become verified Sellers on PixelMart.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/login?redirect=/become-a-seller"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
              >
                Login to Apply <ArrowRight size={14} />
              </Link>
              <Link
                href="/register?redirect=/become-a-seller"
                className="inline-flex h-10 items-center rounded-xl border border-line-strong bg-surface px-5 text-xs font-semibold text-ink hover:bg-surface-subtle"
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : user?.role === "seller" ? (
          <div className="rounded-2xl border border-emerald-200 bg-success-soft p-8 text-center">
            <CheckCircle2 size={34} className="mx-auto text-success" />
            <h2 className="font-heading mt-3 text-xl font-bold text-ink">
              You are an approved Seller!
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Your store <strong>{user.storeName || user.name}</strong> is live. Head to your
              Seller Dashboard to upload products and track earnings.
            </p>
            <Link
              href="/dashboard/seller"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
            >
              Open Seller Dashboard <ArrowRight size={14} />
            </Link>
          </div>
        ) : user?.role === "admin" ? (
          <div className="rounded-2xl border border-line bg-surface p-8 text-center">
            <h2 className="font-heading text-lg font-bold text-ink">Admin Account</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Review and approve incoming seller applications from the Admin Dashboard.
            </p>
            <Link
              href="/dashboard/admin/sellers"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
            >
              Manage Seller Applications <ArrowRight size={14} />
            </Link>
          </div>
        ) : app && app.status === "pending" ? (
          <div className="rounded-2xl border border-amber-200 bg-warning-soft p-8">
            <div className="flex items-start gap-3">
              <Clock size={26} className="mt-0.5 shrink-0 text-warning" />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-xl font-bold text-ink">
                    Application Under Review
                  </h2>
                  <StatusBadge status="pending" />
                </div>
                <p className="text-sm text-ink-muted">
                  Your application for <strong>{app.storeName}</strong> submitted on{" "}
                  {formatDate(app.submittedAt)} is awaiting Admin approval. Once approved, your
                  account will automatically unlock Seller Dashboard access.
                </p>
                <div className="mt-4 rounded-xl border border-amber-200/70 bg-white/80 p-4 text-xs text-ink">
                  <p>
                    <strong>Specialty:</strong> {app.specialty || "General Digital Assets"}
                  </p>
                  <p className="mt-1">
                    <strong>Description:</strong> {app.storeDescription}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
            {app && app.status === "rejected" && (
              <div className="mb-6 rounded-xl border border-red-200 bg-danger-soft p-4 text-xs text-danger">
                <div className="flex items-start gap-2">
                  <XCircle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Previous application was rejected</p>
                    <p className="mt-1">
                      Reason: {app.rejectionReason || "Please update your store details and reapply."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <h2 className="font-heading text-xl font-bold text-ink">Seller Application Form</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Tell us about the digital products you plan to publish on PixelMart.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Store Name *</label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="e.g., Northwind Design Studio"
                  className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">
                  Store Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  placeholder="Describe your creative focus, tools used, and the types of digital products you will offer..."
                  className="w-full rounded-xl border border-line-strong bg-canvas p-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink">Specialty</label>
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="UI Kits, Next.js, Icons..."
                    className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink">Country</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Bangladesh, USA, Germany..."
                    className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">
                  Portfolio / Website URL
                </label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://yourportfolio.com"
                  className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <Button type="submit" size="lg" loading={submitting} className="w-full">
                Submit Seller Application
                <ArrowRight size={15} />
              </Button>
            </form>
          </div>
        )}
      </section>
    </PublicShell>
  );
}
