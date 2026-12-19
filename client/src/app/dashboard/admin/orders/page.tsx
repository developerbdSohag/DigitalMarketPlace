"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Order } from "@/types";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (status !== "all") params.set("status", status);
      const res = await apiRequest<{ data: Order[] }>(
        `/api/v1/orders/admin/all?${params.toString()}`
      );
      setOrders(res.data || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 200);
    return () => clearTimeout(t);
  }, [loadOrders]);

  return (
    <DashboardShell
      role="admin"
      title="Order Management"
      subtitle="Read-only monitoring of verified customer orders. Unverified orders cannot be manually marked as paid."
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Order ID or Buyer email..."
            className="h-10 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-9 text-xs focus:border-accent focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink"
        >
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-line bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Buyer</th>
                <th className="px-5 py-3.5 font-semibold">Products</th>
                <th className="px-5 py-3.5 font-semibold">Amount</th>
                <th className="px-5 py-3.5 font-semibold">Payment</th>
                <th className="px-5 py-3.5 font-semibold">Order Status</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-ink-muted">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-ink-muted">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5 font-mono font-semibold text-ink">{o.orderId}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-ink">{o.buyerName}</p>
                      <p className="text-[11px] text-ink-subtle">{o.buyerEmail}</p>
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">
                      {o.items.map((i) => i.productName).join(", ")}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-ink">
                      {formatCurrency(o.finalAmount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={o.orderStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">{formatDate(o.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
