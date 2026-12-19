"use client";

import React from "react";
import Link from "next/link";
import { GitCompare, Trash2, ShoppingBag, ArrowRight, BadgeCheck, Star } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useCompare } from "@/context/CompareContext";
import { useCart } from "@/context/CartContext";
import { formatCurrency, getEffectivePrice } from "@/lib/utils";

export default function ComparePage() {
  const { items, removeCompare, clearCompare } = useCompare();
  const { addItem } = useCart();

  return (
    <PublicShell>
      <section className="pm-container py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent">
              <GitCompare size={14} /> Side-by-Side Comparison
            </p>
            <h1 className="font-heading mt-1.5 text-3xl font-bold text-ink">
              Compare Digital Products
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Compare up to 3 digital assets across pricing, format, size, ratings, and sales.
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink-muted hover:text-danger"
            >
              <Trash2 size={14} /> Clear All
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-18 text-center">
            <GitCompare size={30} className="mx-auto text-ink-subtle" />
            <h2 className="font-heading mt-4 text-lg font-bold text-ink">
              No products selected to compare
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              Click the compare icon on any product card in Explore Products to compare up to 3
              digital assets side by side.
            </p>
            <Link
              href="/explore"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
            >
              Explore Products <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-subtle/50">
                  <th className="w-44 p-5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Specification
                  </th>
                  {items.map((p) => {
                    const id = p.id || p._id || "";
                    return (
                      <th key={id} className="p-5 align-top">
                        <div className="space-y-3">
                          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-line">
                            <img
                              src={p.thumbnail}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div>
                            <Link
                              href={`/products/${id}`}
                              className="font-heading text-base font-bold text-ink hover:text-accent"
                            >
                              {p.name}
                            </Link>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => addItem(p)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3 text-xs font-semibold text-white hover:bg-accent"
                            >
                              <ShoppingBag size={12} /> Add
                            </button>
                            <button
                              type="button"
                              onClick={() => removeCompare(id)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 text-xs text-ink-muted hover:text-danger"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">Price</td>
                  {items.map((p) => {
                    const eff = getEffectivePrice(p.price, p.discountPrice);
                    return (
                      <td key={p.id} className="p-4">
                        <span className="font-mono text-base font-bold text-ink">
                          {formatCurrency(eff)}
                        </span>
                        {eff < p.price && (
                          <span className="ml-2 font-mono text-xs text-ink-subtle line-through">
                            {formatCurrency(p.price)}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">Category</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-4 text-ink">
                      {p.categoryName || p.category}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">Creator</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-4">
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        {p.sellerName}
                        {p.sellerVerified && <BadgeCheck size={14} className="text-accent" />}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">File Type / Size</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-4 font-mono text-xs text-ink">
                      {p.fileType} · {p.fileSize}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">Software</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-4 text-ink-muted">
                      {p.software || "Cross-platform"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">Rating</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-ink">
                        <Star size={14} className="fill-amber-400 text-amber-400" />
                        {p.averageRating > 0 ? `${p.averageRating.toFixed(1)} (${p.reviewCount})` : "No reviews"}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">Total Sales</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-4 font-mono text-ink">
                      {p.totalSales}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-semibold text-ink-muted">Tags</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(p.tags || []).slice(0, 5).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-muted"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PublicShell>
  );
}
