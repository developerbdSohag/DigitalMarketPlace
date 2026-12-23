"use client";

import React, { useEffect, useState } from "react";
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
import { apiRequest } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

const PIE_COLORS = ["#1D4ED8", "#0F172A", "#059669", "#D97706", "#6366F1", "#64748B", "#0EA5E9", "#B91C1C"];

export default function AdminOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <DashboardShell
      role="admin"
      title="Platform Overview"
      subtitle="Live marketplace telemetry aggregated directly from MongoDB."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Users" value={loading ? "—" : s.totalUsers} icon={Users} />
        <StatCard label="Total Sellers" value={loading ? "—" : s.totalSellers} icon={Store} tone="accent" />
        <StatCard label="Total Buyers" value={loading ? "—" : s.totalBuyers} icon={UserCheck} tone="default" />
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
        <StatCard label="Total Orders" value={loading ? "—" : s.totalOrders} icon={ShoppingBag} tone="accent" />
      </div>

      {/* Charts Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Revenue */}
        <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-7">
          <h2 className="font-heading text-base font-bold text-ink">Monthly Verified Revenue</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Paid orders revenue over time</p>
          <div className="mt-5 h-72">
            {data?.monthlyRevenue?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#52525b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#52525b" }} />
                  <Tooltip formatter={(val: any) => formatCurrency(Number(val))} />
                  <Area type="monotone" dataKey="revenue" stroke="#1D4ED8" strokeWidth={2.2} fill="#EFF6FF" />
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
        <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-5">
          <h2 className="font-heading text-base font-bold text-ink">Category Distribution</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Live MongoDB aggregation by category</p>
          <div className="mt-4 h-52">
            {data?.categoryDistribution?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.categoryDistribution}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {data.categoryDistribution.map((_: any, i: number) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl bg-canvas text-xs text-ink-muted">
                No product data yet.
              </div>
            )}
          </div>
          {data?.categoryDistribution?.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[11px]">
              {data.categoryDistribution.map((c: any, i: number) => (
                <div key={c.category} className="flex items-center justify-between gap-2 min-w-0">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    <span className="truncate text-ink-muted">{c.category}</span>
                  </span>
                  <span className="shrink-0 font-mono font-bold text-ink">{c.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User Registrations */}
        <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-12">
          <h2 className="font-heading text-base font-bold text-ink">User Registrations by Month</h2>
          <p className="mt-0.5 text-xs text-ink-muted">New accounts added across the platform</p>
          <div className="mt-5 h-64">
            {data?.userRegistrations?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.userRegistrations}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#52525b" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#52525b" }} />
                  <Tooltip />
                  <Bar dataKey="users" name="New Users" fill="#0F172A" radius={[6, 6, 0, 0]} />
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
