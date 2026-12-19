"use client";

import React, { useEffect, useState } from "react";
import { DollarSign, Percent, Wallet, TrendingUp } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function SellerEarningsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ data: any }>("/api/v1/orders/seller/earnings")
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary || {
    totalGrossSales: 0,
    totalCommission: 0,
    totalNetEarnings: 0,
    totalUnitsSold: 0,
  };

  return (
    <DashboardShell
      role="seller"
      title="Earnings Report"
      subtitle="Transparent revenue split: 10% platform commission and 90% creator net earnings."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Gross Sales"
          value={loading ? "—" : formatCurrency(s.totalGrossSales)}
          icon={TrendingUp}
        />
        <StatCard
          label="Platform Commission (10%)"
          value={loading ? "—" : formatCurrency(s.totalCommission)}
          icon={Percent}
          tone="danger"
        />
        <StatCard
          label="Estimated Net Earnings (90%)"
          value={loading ? "—" : formatCurrency(s.totalNetEarnings)}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Verified Units Sold"
          value={loading ? "—" : s.totalUnitsSold}
          icon={DollarSign}
          tone="accent"
        />
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="border-b border-line px-6 py-4">
          <h2 className="font-heading text-base font-bold text-ink">Verified Earnings History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Order ID</th>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 font-semibold">Gross</th>
                <th className="px-5 py-3 font-semibold">Fee (10%)</th>
                <th className="px-5 py-3 text-right font-semibold">Net (90%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.history?.length > 0 ? (
                data.history.map((h: any, i: number) => (
                  <tr key={`${h.orderId}-${i}`} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5 font-mono font-semibold text-ink">{h.orderId}</td>
                    <td className="px-5 py-3.5 text-ink">{h.productName}</td>
                    <td className="px-5 py-3.5 text-ink-muted">{formatDate(h.date)}</td>
                    <td className="px-5 py-3.5 font-mono text-ink">
                      {formatCurrency(h.grossSale)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-danger">
                      -{formatCurrency(h.commission)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-success">
                      {formatCurrency(h.netEarnings)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-ink-muted">
                    No earnings history yet.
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
