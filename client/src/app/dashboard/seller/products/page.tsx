"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { PlusCircle, Eye, Trash2, Archive, Bell, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PaginationMeta, Product } from "@/types";

export default function SellerProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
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
      const res = await apiRequest<{ data: Product[]; pagination?: PaginationMeta }>(
        `/api/v1/products/seller/my-products?status=${statusFilter}&page=${page}&limit=6`
      );
      setProducts(res.data || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleDelete = async (p: Product) => {
    const confirm = await Swal.fire({
      title: p.totalSales > 0 ? "Archive this product?" : "Delete this product?",
      text:
        p.totalSales > 0
          ? "This asset has existing customer sales, so it will be archived to preserve buyer access."
          : "This action permanently removes your product listing.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b91c1c",
      confirmButtonText: p.totalSales > 0 ? "Archive" : "Delete",
    });
    if (!confirm.isConfirmed) return;
    try {
      const res = await apiRequest<{ message: string }>(`/api/v1/products/${p.id}`, {
        method: "DELETE",
      });
      toast.success(res.message);
      loadProducts();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handlePushUpdate = async (p: Product) => {
    const { value: formValues } = await Swal.fire({
      title: `Push Update — ${p.name}`,
      html:
        `<input id="pm-ver" class="swal2-input" placeholder="New version (e.g., 1.2.0)" value="${p.version || "1.0.0"}">` +
        `<textarea id="pm-notes" class="swal2-textarea" placeholder="Describe what changed for existing buyers..."></textarea>`,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: "#1D4ED8",
      confirmButtonText: "Notify Buyers",
      preConfirm: () => {
        const version = (document.getElementById("pm-ver") as HTMLInputElement).value.trim();
        const updateNote = (document.getElementById("pm-notes") as HTMLTextAreaElement).value.trim();
        if (!updateNote) {
          Swal.showValidationMessage("Please enter changelog notes.");
          return false;
        }
        return { version, updateNote };
      },
    });
    if (!formValues) return;
    try {
      await apiRequest(`/api/v1/products/${p.id}`, {
        method: "PATCH",
        body: JSON.stringify(formValues),
      });
      toast.success("Update published! Buyers will see the new version badge.");
      loadProducts();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      role="seller"
      title="My Products"
      subtitle="Manage listings, review admin feedback, and push updates to buyers."
      action={
        <Link
          href="/dashboard/seller/products/add"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-semibold text-white hover:bg-accent"
        >
          <PlusCircle size={14} /> Add Product
        </Link>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {["all", "approved", "pending", "rejected", "archived"].map((st) => (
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

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-line bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Product</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Price</th>
                <th className="px-5 py-3.5 font-semibold">Sales</th>
                <th className="px-5 py-3.5 font-semibold">Rating</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Created</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-ink-muted">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center text-ink-muted">
                    No products found.{" "}
                    <Link
                      href="/dashboard/seller/products/add"
                      className="font-semibold text-accent hover:underline"
                    >
                      Submit your first digital product
                    </Link>
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <React.Fragment key={p.id}>
                    <tr className="hover:bg-canvas/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.thumbnail}
                            alt={p.name}
                            className="h-10 w-14 shrink-0 rounded-lg object-cover"
                          />
                          <div>
                            <p className="font-semibold text-ink">{p.name}</p>
                            <p className="font-mono text-[10px] text-ink-subtle">
                              {p.fileType} · v{p.version || "1.0.0"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-ink-muted">{p.categoryName || p.category}</td>
                      <td className="px-5 py-3.5 font-mono font-semibold text-ink">
                        {formatCurrency(p.discountPrice || p.price)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-ink">{p.totalSales}</td>
                      <td className="px-5 py-3.5 font-mono text-ink">
                        {p.averageRating > 0 ? `${p.averageRating.toFixed(1)}★` : "—"}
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
                            title="View Details"
                          >
                            <Eye size={13} />
                          </Link>
                          {p.status === "approved" && (
                            <button
                              type="button"
                              onClick={() => handlePushUpdate(p)}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-accent hover:bg-accent-soft"
                              title="Push Product Update Notification"
                            >
                              <Bell size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-danger"
                            title={p.totalSales > 0 ? "Archive" : "Delete"}
                          >
                            {p.totalSales > 0 ? <Archive size={13} /> : <Trash2 size={13} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {p.status === "rejected" && p.rejectionReason && (
                      <tr className="bg-danger-soft/70">
                        <td colSpan={8} className="px-5 py-2.5 text-xs text-danger">
                          <div className="flex items-center gap-2">
                            <AlertCircle size={14} className="shrink-0" />
                            <span>
                              <strong>Admin Rejection Reason:</strong> {p.rejectionReason}
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        className="mt-5"
        pagination={pagination}
        label="listings"
        onPageChange={(nextPage) => setPage(nextPage)}
      />
    </DashboardShell>
  );
}
