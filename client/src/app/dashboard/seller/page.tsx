"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  CheckCircle2,
  Clock,
  XCircle,
  TrendingUp,
  DollarSign,
  Star,
  PlusCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { ChartTooltip, useChartTheme } from "@/components/dashboard/ChartTheme";
import { apiRequest } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

export default function SellerOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const chart = useChartTheme();

  useEffect(() => {
    apiRequest<{ data: any }>("/api/v1/analytics/seller")
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const s = data?.stats || {
    totalProducts: 0,
    approvedProducts: 0,
    pendingProducts: 0,
    rejectedProducts: 0,
    totalSales: 0,
    grossSales: 0,
    estimatedEarnings: 0,
    averageRating: 0,
  };

  return (
    <DashboardShell
      role="seller"
      title="Creator Studio"
      subtitle="Live MongoDB sales, earnings (90% share), and catalog metrics."
      action={
        <Link
          href="/dashboard/seller/products/add"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-semibold text-white hover:bg-accent"
        >
          <PlusCircle size={14} /> Add Product
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Products" value={loading ? "—" : s.totalProducts} icon={Package} />
        <StatCard
          label="Approved Products"
          value={loading ? "—" : s.approvedProducts}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Pending Review"
          value={loading ? "—" : s.pendingProducts}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Rejected Products"
          value={loading ? "—" : s.rejectedProducts}
          icon={XCircle}
          tone="danger"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Units Sold"
          value={loading ? "—" : s.totalSales}
          hint="Verified paid orders"
          icon={TrendingUp}
          tone="accent"
        />
        <StatCard
          label="Estimated Net Earnings (90%)"
          value={loading ? "—" : formatCurrency(s.estimatedEarnings)}
          hint={`From ${formatCurrency(s.grossSales)} gross sales`}
          icon={DollarSign}
          tone="success"
        />
        <StatCard
          label="Average Product Rating"
          value={loading ? "—" : s.averageRating > 0 ? `${s.averageRating.toFixed(1)} ★` : "—"}
          hint="Across reviewed assets"
          icon={Star}
          tone="warning"
        />
      </div>

      {/* Charts + Best Sellers */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-7">
          <h2 className="font-heading text-base font-bold text-ink">Monthly Sales & Earnings</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Gross sales vs. your 90% net earnings</p>
          <div className="mt-5 h-72 w-full">
            {data?.monthlyStats?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.monthlyStats}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  barGap={6}
                >
                  <defs>
                    <linearGradient id="pmGrossBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chart.grossTop} stopOpacity={0.95} />
                      <stop offset="100%" stopColor={chart.grossBottom} stopOpacity={0.82} />
                    </linearGradient>
                    <linearGradient id="pmNetBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chart.netTop} stopOpacity={0.95} />
                      <stop offset="100%" stopColor={chart.netBottom} stopOpacity={0.82} />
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
                    cursor={{ fill: chart.cursorFill, radius: 8 }}
                    content={
                      <ChartTooltip valueFormatter={(val) => formatCurrency(val)} />
                    }
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => (
                      <span className="text-xs font-medium" style={{ color: chart.legendText }}>
                        {value}
                      </span>
                    )}
                    wrapperStyle={{ paddingTop: 10 }}
                  />
                  <Bar
                    dataKey="grossRevenue"
                    name="Gross Sales"
                    fill="url(#pmGrossBar)"
                    color={chart.grossTop}
                    radius={[8, 8, 3, 3]}
                    maxBarSize={38}
                  />
                  <Bar
                    dataKey="netEarnings"
                    name="Net Earnings (90%)"
                    fill="url(#pmNetBar)"
                    color={chart.netTop}
                    radius={[8, 8, 3, 3]}
                    maxBarSize={38}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl bg-canvas text-xs text-ink-muted">
                No verified paid sales yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-5">
          <h2 className="font-heading text-base font-bold text-ink">Best-Selling Products</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Your highest performing assets</p>
          <div className="mt-4 space-y-3">
            {data?.bestSellingProducts?.length > 0 ? (
              data.bestSellingProducts.map((p: any) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={p.thumbnail}
                      alt={p.name}
                      className="h-10 w-14 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/products/${p.id}`}
                        className="block truncate text-xs font-bold text-ink hover:text-accent"
                      >
                        {p.name}
                      </Link>
                      <p className="text-[11px] text-ink-subtle">
                        {p.categoryName} · {p.averageRating > 0 ? `${p.averageRating.toFixed(1)}★` : "New"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-accent-soft px-2.5 py-1 font-mono text-xs font-bold text-accent">
                    {p.totalSales} sold
                  </span>
                </div>
              ))
            ) : (
              <p className="py-10 text-center text-xs text-ink-muted">
                Publish your first asset to track top performers.
              </p>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
