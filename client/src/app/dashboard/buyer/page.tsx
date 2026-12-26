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
import { ChartTooltip, useChartTheme } from "@/components/dashboard/ChartTheme";
import { StatusBadge } from "@/components/ui/Badge";
import { apiRequest, downloadProtectedProduct } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

export default function BuyerOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const chart = useChartTheme();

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
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold text-ink">Monthly Spending</h2>
              <p className="mt-0.5 text-xs text-ink-muted">Aggregated from your paid orders</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: chart.spending }}
              />
              Spent
            </span>
          </div>
          <div className="mt-5 h-64 w-full">
            {data?.monthlySpending?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.monthlySpending}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="pmSpendingFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chart.spendingGradTop} />
                      <stop offset="100%" stopColor={chart.spendingGradBottom} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    vertical={false}
                    stroke={chart.grid}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: chart.tick }}
                    axisLine={{ stroke: chart.axisLine }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: chart.tick }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip
                    cursor={{
                      stroke: chart.cursorStroke,
                      strokeWidth: 1.5,
                      strokeDasharray: "4 4",
                    }}
                    content={
                      <ChartTooltip valueFormatter={(val) => formatCurrency(val)} />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="spent"
                    name="Spent"
                    stroke={chart.spending}
                    strokeWidth={2.6}
                    fill="url(#pmSpendingFill)"
                    dot={{
                      r: 4,
                      fill: chart.revenueDotFill,
                      stroke: chart.spending,
                      strokeWidth: 2.2,
                    }}
                    activeDot={{
                      r: 6,
                      fill: chart.spending,
                      stroke: chart.revenueDotFill,
                      strokeWidth: 2.5,
                    }}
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

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-5">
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
