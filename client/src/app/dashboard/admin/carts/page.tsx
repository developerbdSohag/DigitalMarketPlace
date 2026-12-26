"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShoppingCart, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/Badge";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CartItem } from "@/context/CartContext";

interface UserCartRecord {
  userId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  image?: string;
  itemCount: number;
  subtotal: number;
  items: CartItem[];
  updatedAt?: string;
}

export default function AdminCartsPage() {
  const [carts, setCarts] = useState<UserCartRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCarts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ data: UserCartRecord[] }>("/api/v1/users/admin/carts");
      setCarts(res.data || []);
    } catch (err: any) {
      toast.error(err.message || "Could not load user carts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCarts();
  }, [loadCarts]);

  const handleClearUserCart = async (record: UserCartRecord) => {
    const confirm = await Swal.fire({
      title: `Clear ${record.name}'s cart?`,
      text: `This removes all ${record.itemCount} saved item(s) from this user's private cart.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b91c1c",
      confirmButtonText: "Clear Cart",
    });
    if (!confirm.isConfirmed) return;

    try {
      await apiRequest(`/api/v1/users/admin/${record.userId}/cart`, { method: "DELETE" });
      toast.success(`Cleared ${record.name}'s cart.`);
      loadCarts();
    } catch (err: any) {
      toast.error(err.message || "Could not clear cart.");
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Saved User Carts"
      subtitle="Private per-user carts stored in MongoDB. Only the owner (and Admin) can view or clear each cart."
      action={
        <button
          type="button"
          onClick={loadCarts}
          className="pm-neu-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      }
    >
      {loading ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center text-sm text-ink-muted">
          Loading saved carts...
        </div>
      ) : carts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-14 text-center">
          <ShoppingCart size={30} className="mx-auto text-ink-subtle" />
          <h2 className="font-heading mt-3 text-lg font-bold text-ink">No active saved carts</h2>
          <p className="mt-1 text-sm text-ink-muted">
            When logged-in users save items to their cart, they will appear privately under their
            account here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {carts.map((record) => (
            <div
              key={record.userId}
              className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      record.image ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(record.name)}&background=2563EB&color=fff`
                    }
                    alt={record.name}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-sm font-bold text-ink">{record.name}</h3>
                      <Badge tone="neutral">{record.role}</Badge>
                      <Badge tone="accent">{record.itemCount} item(s)</Badge>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {record.email} · Updated {formatDate(record.updatedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[11px] text-ink-subtle">Cart Value</p>
                    <p className="font-mono text-base font-bold text-ink">
                      {formatCurrency(record.subtotal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleClearUserCart(record)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-danger-soft px-3.5 text-xs font-semibold text-danger hover:bg-red-100"
                  >
                    <Trash2 size={13} /> Clear Cart
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {record.items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center gap-3 rounded-xl border border-line bg-canvas p-3"
                  >
                    <img
                      src={item.thumbnail}
                      alt={item.name}
                      className="h-11 w-15 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-ink">{item.name}</p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {formatCurrency(
                          typeof item.discountPrice === "number" &&
                            item.discountPrice > 0 &&
                            item.discountPrice < item.price
                            ? item.discountPrice
                            : item.price
                        )}{" "}
                        · {item.fileType}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
