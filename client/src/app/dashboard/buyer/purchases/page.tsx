"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Bell, Receipt } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatusBadge, Badge } from "@/components/ui/Badge";
import { apiRequest, downloadProtectedProduct } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Order } from "@/types";

export default function BuyerPurchasesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ data: Order[] }>("/api/v1/orders/my-orders")
      .then((res) => setOrders(res.data || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      role="buyer"
      title="My Purchases"
      subtitle="View order details, transaction IDs, product update alerts, and download your files."
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-line bg-surface-subtle/60 text-ink-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Purchase Date</th>
                <th className="px-5 py-3.5 font-semibold">Products</th>
                <th className="px-5 py-3.5 font-semibold">Total</th>
                <th className="px-5 py-3.5 font-semibold">Payment</th>
                <th className="px-5 py-3.5 font-semibold">Order Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-ink-muted">
                    Loading purchases...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center text-ink-muted">
                    You have not placed any orders yet.{" "}
                    <Link href="/explore" className="font-semibold text-accent hover:underline">
                      Explore products
                    </Link>
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <React.Fragment key={order.id}>
                    <tr className="hover:bg-canvas/60">
                      <td className="px-5 py-4 font-mono font-semibold text-ink">
                        {order.orderId}
                      </td>
                      <td className="px-5 py-4 text-ink-muted">{formatDate(order.createdAt)}</td>
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          {order.items.map((item) => (
                            <div key={item.productId} className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium text-ink">{item.productName}</span>
                              {item.hasNewUpdate && (
                                <Badge tone="accent">
                                  <Bell size={10} /> Update v{item.currentVersion}
                                </Badge>
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono font-bold text-ink">
                        {formatCurrency(order.finalAmount)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setExpanded(expanded === order.id ? null : order.id)
                          }
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line-strong px-2.5 text-xs font-semibold text-ink hover:bg-surface-subtle"
                        >
                          <Receipt size={12} />
                          {expanded === order.id ? "Hide" : "View"}
                        </button>
                      </td>
                    </tr>

                    {expanded === order.id && (
                      <tr className="bg-canvas/80">
                        <td colSpan={7} className="px-6 py-5">
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs mb-4">
                            <div>
                              <span className="text-ink-subtle">Transaction ID</span>
                              <p className="mt-0.5 font-mono text-ink break-all">
                                {order.transactionId || "—"}
                              </p>
                            </div>
                            <div>
                              <span className="text-ink-subtle">Payment Breakdown</span>
                              <p className="mt-0.5 text-ink">
                                Subtotal {formatCurrency(order.subtotal)} · Discount{" "}
                                <span className="text-success">
                                  -{formatCurrency(order.discount)}
                                </span>
                                {order.couponCode ? ` (${order.couponCode})` : ""}
                              </p>
                            </div>
                            <div>
                              <span className="text-ink-subtle">Verified Date</span>
                              <p className="mt-0.5 text-ink">
                                {formatDate(order.validationDate || order.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2.5">
                            {order.items.map((item) => (
                              <div
                                key={item.productId}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={item.thumbnail}
                                    alt={item.productName}
                                    className="h-11 w-16 rounded-lg object-cover"
                                  />
                                  <div className="min-w-0">
                                    <Link
                                      href={`/products/${item.productId}`}
                                      className="truncate text-sm font-bold text-ink hover:text-accent"
                                    >
                                      {item.productName}
                                    </Link>
                                    <p className="text-[11px] text-ink-muted">
                                      {item.fileType} · {item.fileSize} · v{item.currentVersion || "1.0.0"}
                                    </p>
                                    {item.hasNewUpdate && item.latestUpdate && (
                                      <p className="mt-1 text-[11px] font-medium text-accent">
                                        New Update (v{item.latestUpdate.version}):{" "}
                                        {item.latestUpdate.notes}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {order.paymentStatus === "paid" ? (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await downloadProtectedProduct(
                                          item.productId,
                                          `${item.productName}.txt`
                                        );
                                        toast.success("Download started.");
                                      } catch (err: any) {
                                        toast.error(err.message);
                                      }
                                    }}
                                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-semibold text-white hover:bg-accent"
                                  >
                                    <Download size={13} /> Download File
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-ink-subtle">
                                    Available after payment
                                  </span>
                                )}
                              </div>
                            ))}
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
    </DashboardShell>
  );
}
