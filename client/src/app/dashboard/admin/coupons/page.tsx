"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Power } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Coupon } from "@/types";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState("");
  const [type, setType] = useState<"percentage" | "fixed">("percentage");
  const [value, setValue] = useState("15");
  const [minSpend, setMinSpend] = useState("20");
  const [usageLimit, setUsageLimit] = useState("100");
  const [expiresAt, setExpiresAt] = useState("2027-12-31");
  const [description, setDescription] = useState("");

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ data: Coupon[] }>("/api/v1/categories/coupons/all");
      setCoupons(res.data || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest("/api/v1/categories/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          type,
          value: Number(value),
          minSpend: Number(minSpend) || 0,
          usageLimit: Number(usageLimit) || 100,
          expiresAt,
          description: description.trim(),
        }),
      });
      toast.success("Coupon created!");
      setCode("");
      setDescription("");
      loadCoupons();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c: Coupon) => {
    try {
      await apiRequest(`/api/v1/categories/coupons/${c.code}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      toast.success(`Coupon ${!c.isActive ? "activated" : "paused"}.`);
      loadCoupons();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (c: Coupon) => {
    try {
      await apiRequest(`/api/v1/categories/coupons/${c.code}`, { method: "DELETE" });
      toast.success("Coupon deleted.");
      loadCoupons();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Coupons & Discounts"
      subtitle="Manage checkout promo codes embedded cleanly within the six-collection MongoDB schema."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="h-fit space-y-4 rounded-2xl border border-line bg-surface p-6 lg:col-span-4"
        >
          <h2 className="font-heading flex items-center gap-2 text-base font-bold text-ink">
            <Plus size={16} className="text-accent" /> Create Coupon
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Code</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SPRING25"
              className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3 font-mono text-xs uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-2 text-xs"
              >
                <option value="percentage">Percent (%)</option>
                <option value="fixed">Fixed ($)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Value</label>
              <input
                required
                type="number"
                min="1"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Min Spend ($)</label>
              <input
                type="number"
                min="0"
                value={minSpend}
                onChange={(e) => setMinSpend(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Usage Limit</label>
              <input
                type="number"
                min="1"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Expiry Date</label>
            <input
              required
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Seasonal creator discount"
              className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3 text-xs"
            />
          </div>

          <Button type="submit" loading={saving} className="w-full">
            Create Coupon
          </Button>
        </form>

        <div className="space-y-3 lg:col-span-8">
          {loading ? (
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
              Loading coupons...
            </div>
          ) : coupons.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center text-sm text-ink-muted">
              No coupons created yet.
            </div>
          ) : (
            coupons.map((c) => (
              <div
                key={c.code}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-ink">{c.code}</span>
                    <Badge tone={c.isActive ? "success" : "neutral"}>
                      {c.isActive ? "active" : "paused"}
                    </Badge>
                    <Badge tone="accent">
                      {c.type === "percentage" ? `${c.value}% off` : `$${c.value} off`}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {c.description || "Checkout discount coupon"} · Min spend ${c.minSpend} · Used{" "}
                    {c.usedCount}/{c.usageLimit} · Expires {formatDate(c.expiresAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(c)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line-strong px-2.5 text-xs font-semibold text-ink hover:bg-surface-subtle"
                  >
                    <Power size={12} /> {c.isActive ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink-muted hover:text-danger"
                    title="Delete coupon"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
