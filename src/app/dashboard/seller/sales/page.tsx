"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function SellerSalesPage() {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ data: any[] }>("/api/v1/orders/seller/sales")
      .then((res) => setSales(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      role="seller"
      title="Sales Ledger"
      subtitle="Verified paid order items associated exclusively with your products."
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-line bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Product</th>
                <th className="px-5 py-3.5 font-semibold">Purchase Date</th>
                <th className="px-5 py-3.5 font-semibold">Qty</th>
                <th className="px-5 py-3.5 font-semibold">Gross Sale</th>
                <th className="px-5 py-3.5 font-semibold">Commission (10%)</th>
                <th className="px-5 py-3.5 text-right font-semibold">Net Earnings (90%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-ink-muted">
                    Loading sales...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center text-ink-muted">
                    No paid sales recorded for your products yet.
                  </td>
                </tr>
              ) : (
                sales.map((s, idx) => (
                  <tr key={`${s.orderId}-${s.productId}-${idx}`} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5 font-mono font-semibold text-ink">{s.orderId}</td>
                    <td className="px-5 py-3.5 font-medium text-ink">{s.productName}</td>
                    <td className="px-5 py-3.5 text-ink-muted">{formatDate(s.purchaseDate)}</td>
                    <td className="px-5 py-3.5 font-mono text-ink">{s.quantity}</td>
                    <td className="px-5 py-3.5 font-mono text-ink">{formatCurrency(s.grossSale)}</td>
                    <td className="px-5 py-3.5 font-mono text-danger">
                      -{formatCurrency(s.commission)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-success">
                      {formatCurrency(s.netEarnings)}
                    </td>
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
