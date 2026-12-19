"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, DollarSign, Download, MessageSquare, ArrowRight } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/ui/Badge";
import { apiRequest, downloadProtectedProduct } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

export default function BuyerOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ data: any }>("/api/v1/analytics/buyer")
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {
    totalPurchases: 0,
    totalSpent: 0,
    downloadableProducts: 0,
    totalReviews: 0,
  };

  return (
    <DashboardShell
      role="buyer"
      title="Buyer Overview"
      subtitle="Your purchases, downloads, and reviews powered by live MongoDB data."
      action={
        <Link
          href="/explore"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-semibold text-white hover:bg-accent"
        >
          Browse Assets <ArrowRight size={13} />
        </Link>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Purchases"
          value={loading ? "—" : stats.totalPurchases}
          hint="Verified paid orders"
          icon={ShoppingBag}
          tone="accent"
        />
        <StatCard
          label="Total Amount Spent"
          value={loading ? "—" : formatCurrency(stats.totalSpent)}
          hint="Lifetime digital spend"
          icon={DollarSign}
          tone="success"
        />
        <StatCard
          label="Downloadable Products"
          value={loading ? "—" : stats.downloadableProducts}
          hint="Licensed items ready"
          icon={Download}
          tone="warning"
        />
        <StatCard
          label="Total Reviews"
          value={loading ? "—" : stats.totalReviews}
          hint="Verified reviews shared"
          icon={MessageSquare}
          tone="default"
        />
      </div>

      {/* Spending Chart + Recent Downloads */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-7">
          <h2 className="font-heading text-base font-bold text-ink">Monthly Spending</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Aggregated from your paid orders</p>
          <div className="mt-5 h-64 w-full">
            {data?.monthlySpending?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.monthlySpending}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#52525b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#52525b" }} />
                  <Tooltip formatter={(val: any) => formatCurrency(Number(val))} />
                  <Area
                    type="monotone"
                    dataKey="spent"
                    stroke="#1D4ED8"
                    strokeWidth={2}
                    fill="#EFF6FF"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl bg-canvas text-xs text-ink-muted">
                No spending history yet. Purchase an asset to see your activity chart.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-5">
          <h2 className="font-heading text-base font-bold text-ink">Recently Accessed Downloads</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Jump back into your licensed files</p>
          <div className="mt-4 space-y-3">
            {data?.recentDownloads?.length > 0 ? (
              data.recentDownloads.map((item: any, idx: number) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={item.thumbnail}
                      alt={item.productName}
                      className="h-10 w-14 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">{item.productName}</p>
                      <p className="text-[11px] text-ink-subtle">
                        {item.fileType} · Last accessed {formatDate(item.lastDownloadedAt)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await downloadProtectedProduct(item.productId, `${item.productName}.txt`);
                        toast.success("Download started.");
                      } catch (err: any) {
                        toast.error(err.message);
                      }
                    }}
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-ink text-white hover:bg-accent"
                    title="Download again"
                  >
                    <Download size={14} />
                  </button>
                </div>
              ))
            ) : (
              <p className="py-10 text-center text-xs text-ink-muted">
                No downloads recorded yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Purchases Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-heading text-base font-bold text-ink">Recent Purchases</h2>
          <Link
            href="/dashboard/buyer/purchases"
            className="text-xs font-semibold text-accent hover:underline"
          >
            View All →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-6 py-3 font-semibold">Order ID</th>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Items</th>
                <th className="px-6 py-3 font-semibold">Total</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.recentPurchases?.length > 0 ? (
                data.recentPurchases.map((order: any) => (
                  <tr key={order.id} className="hover:bg-canvas/70">
                    <td className="px-6 py-3.5 font-mono font-semibold text-ink">
                      {order.orderId}
                    </td>
                    <td className="px-6 py-3.5 text-ink-muted">{formatDate(order.createdAt)}</td>
                    <td className="px-6 py-3.5 text-ink">
                      {order.items?.length || 0} asset(s)
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold text-ink">
                      {formatCurrency(order.finalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-ink-muted">
                    No purchases yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
