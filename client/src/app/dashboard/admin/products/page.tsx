"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Archive, Trash2, Eye, Search } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PaginationMeta, Product } from "@/types";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    pageSize: 6,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        limit: "6",
      });
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      const res = await apiRequest<{ data: Product[]; pagination?: PaginationMeta }>(
        `/api/v1/products/admin/all?${params.toString()}`
      );
      setProducts(res.data || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, page]);

  useEffect(() => {
    const t = setTimeout(loadProducts, 180);
    return () => clearTimeout(t);
  }, [loadProducts]);

  const updateStatus = async (p: Product, status: "approved" | "rejected" | "archived") => {
    let rejectionReason = "";
    if (status === "rejected") {
      const { value } = await Swal.fire({
        title: `Reject "${p.name}"`,
        input: "textarea",
        inputLabel: "Rejection Reason (shown to Seller)",
        inputPlaceholder: "Provide clear feedback explaining why this asset was rejected...",
        showCancelButton: true,
        confirmButtonColor: "#b91c1c",
        inputValidator: (v) =>
          !v || v.trim().length < 5 ? "Please enter at least 5 characters." : null,
      });
      if (!value) return;
      rejectionReason = value;
    }

    try {
      await apiRequest(`/api/v1/products/admin/${p.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, rejectionReason }),
      });
      toast.success(`Product marked as ${status}.`);
      loadProducts();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (p: Product) => {
    const confirm = await Swal.fire({
      title: `Delete "${p.name}"?`,
      text: "This permanently removes the product record.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b91c1c",
      confirmButtonText: "Delete",
    });
    if (!confirm.isConfirmed) return;
    try {
      await apiRequest(`/api/v1/products/admin/${p.id}`, { method: "DELETE" });
      toast.success("Product deleted.");
      loadProducts();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Product Moderation"
      subtitle="Review, approve, reject with feedback, archive, or remove marketplace listings."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["all", "pending", "approved", "rejected", "archived"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-all ${
                statusFilter === st ? "pm-neu-btn-active" : "pm-neu-btn"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-xs">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle"
          />
          <input
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search products or sellers..."
            className="h-9 w-full rounded-full border border-line-strong bg-surface pr-3.5 pl-9 text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-line bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Product</th>
                <th className="px-5 py-3.5 font-semibold">Seller</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Price</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Submitted</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-ink-muted">
                    Loading products...
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.thumbnail}
                          alt={p.name}
                          className="h-10 w-14 shrink-0 rounded-lg object-cover"
                        />
                        <span className="font-semibold text-ink">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">{p.sellerName}</td>
                    <td className="px-5 py-3.5 text-ink-muted">{p.categoryName || p.category}</td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-ink">
                      {formatCurrency(p.discountPrice || p.price)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">{formatDate(p.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/products/${p.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink"
                          title="View"
                        >
                          <Eye size={13} />
                        </Link>
                        {p.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => updateStatus(p, "approved")}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-emerald-200 bg-success-soft text-success"
                            title="Approve"
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        )}
                        {p.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => updateStatus(p, "rejected")}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-danger-soft text-danger"
                            title="Reject with reason"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updateStatus(p, "archived")}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink"
                          title="Archive"
                        >
                          <Archive size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-danger"
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        className="mt-5"
        pagination={pagination}
        label="products"
        onPageChange={(nextPage) => setPage(nextPage)}
      />
    </DashboardShell>
  );
}
