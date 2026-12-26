"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Store,
  ShoppingBag,
  Package,
  Clock,
  DollarSign,
  UserCheck,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { ChartTooltip, useChartTheme } from "@/components/dashboard/ChartTheme";
import { apiRequest } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

export default function AdminOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const chart = useChartTheme();

  useEffect(() => {
    apiRequest<{ data: any }>("/api/v1/analytics/admin")
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const s = data?.stats || {
    totalUsers: 0,
    totalSellers: 0,
    totalBuyers: 0,
    totalProducts: 0,
    pendingApprovals: 0,
    totalOrders: 0,
    verifiedGrossRevenue: 0,
    platformCommission: 0,
    pendingSellerApps: 0,
  };

  const categoryData = useMemo(() => {
    const raw = (data?.categoryDistribution || []) as Array<{ category: string; count: number }>;
    return raw.map((item, i) => ({
      ...item,
      __sliceColor: chart.pie[i % chart.pie.length],
    }));
  }, [data?.categoryDistribution, chart.pie]);

  const totalCategorized = useMemo(
    () => categoryData.reduce((acc, item) => acc + Number(item.count || 0), 0),
    [categoryData]
  );

  return (
    <DashboardShell
      role="admin"
      title="Platform Overview"
      subtitle="Live marketplace telemetry aggregated directly from MongoDB."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Users" value={loading ? "—" : s.totalUsers} icon={Users} />
        <StatCard
          label="Total Sellers"
          value={loading ? "—" : s.totalSellers}
          icon={Store}
          tone="accent"
        />
        <StatCard
          label="Total Buyers"
          value={loading ? "—" : s.totalBuyers}
          icon={UserCheck}
          tone="default"
        />
        <StatCard
          label="Verified Gross Revenue"
          value={loading ? "—" : formatCurrency(s.verifiedGrossRevenue)}
          hint={`Platform fee (10%): ${formatCurrency(s.platformCommission)}`}
          icon={DollarSign}
          tone="success"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Products" value={loading ? "—" : s.totalProducts} icon={Package} />
        <StatCard
          label="Pending Product Approvals"
          value={loading ? "—" : s.pendingApprovals}
          hint={`${s.pendingSellerApps || 0} pending seller application(s)`}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Total Orders"
          value={loading ? "—" : s.totalOrders}
          icon={ShoppingBag}
          tone="accent"
        />
      </div>

      {/* Charts Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Revenue */}
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold text-ink">
                Monthly Verified Revenue
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">Paid orders revenue over time</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: chart.revenue }}
              />
              Revenue
            </span>
          </div>
          <div className="mt-5 h-72">
            {data?.monthlyRevenue?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.monthlyRevenue}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="pmRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chart.revenueGradTop} />
                      <stop offset="55%" stopColor={chart.revenueGradMid} />
                      <stop offset="100%" stopColor={chart.revenueGradBottom} />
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
                      <ChartTooltip
                        valueFormatter={(val) => formatCurrency(val)}
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke={chart.revenue}
                    strokeWidth={2.8}
                    fill="url(#pmRevenueFill)"
                    dot={{
                      r: 4,
                      fill: chart.revenueDotFill,
                      stroke: chart.revenue,
                      strokeWidth: 2.2,
                    }}
                    activeDot={{
                      r: 6,
                      fill: chart.revenue,
                      stroke: chart.revenueDotFill,
                      strokeWidth: 2.5,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl bg-canvas text-xs text-ink-muted">
                No revenue records yet.
              </div>
            )}
          </div>
        </div>

        {/* Category Distribution */}
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-5">
          <div>
            <h2 className="font-heading text-base font-bold text-ink">Category Distribution</h2>
            <p className="mt-0.5 text-xs text-ink-muted">Live MongoDB aggregation by category</p>
          </div>
          <div className="relative mt-4 h-56">
            {categoryData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="count"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                      cornerRadius={6}
                      stroke={chart.pieStroke}
                      strokeWidth={2}
                    >
                      {categoryData.map((entry, i) => (
                        <Cell key={`${entry.category}-${i}`} fill={entry.__sliceColor} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <ChartTooltip
                          valueFormatter={(val) => {
                            const pct =
                              totalCategorized > 0
                                ? Math.round((val / totalCategorized) * 100)
                                : 0;
                            return `${val} (${pct}%)`;
                          }}
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-heading text-2xl font-extrabold leading-none text-ink tabular-nums">
                    {totalCategorized}
                  </span>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                    Assets
                  </span>
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl bg-canvas text-xs text-ink-muted">
                No product data yet.
              </div>
            )}
          </div>
          {categoryData.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3.5 text-[11px]">
              {categoryData.map((c) => {
                const pct =
                  totalCategorized > 0 ? Math.round((c.count / totalCategorized) * 100) : 0;
                return (
                  <div
                    key={c.category}
                    className="flex min-w-0 items-center justify-between gap-2 rounded-lg px-1.5 py-0.5 transition-colors hover:bg-canvas"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-surface"
                        style={{ backgroundColor: c.__sliceColor }}
                      />
                      <span className="truncate font-medium text-ink-muted">{c.category}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-bold text-ink tabular-nums">
                      {c.count}
                      <span className="ml-1 font-sans text-[10px] font-normal text-ink-subtle">
                        {pct}%
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* User Registrations */}
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-12">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold text-ink">
                User Registrations by Month
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">New accounts added across the platform</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  background: `linear-gradient(135deg, ${chart.usersTop}, ${chart.usersBottom})`,
                }}
              />
              New Users
            </span>
          </div>
          <div className="mt-5 h-68">
            {data?.userRegistrations?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.userRegistrations}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="pmUsersBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chart.usersTop} stopOpacity={0.95} />
                      <stop offset="100%" stopColor={chart.usersBottom} stopOpacity={0.82} />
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
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: chart.tick }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    cursor={{ fill: chart.cursorFill, radius: 10 }}
                    content={
                      <ChartTooltip
                        valueFormatter={(val) => `${val} ${val === 1 ? "account" : "accounts"}`}
                      />
                    }
                  />
                  <Bar
                    dataKey="users"
                    name="New Users"
                    fill="url(#pmUsersBar)"
                    color={chart.usersTop}
                    radius={[10, 10, 4, 4]}
                    maxBarSize={64}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl bg-canvas text-xs text-ink-muted">
                No registration records yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
