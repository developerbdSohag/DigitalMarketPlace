"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X, Send, Loader2, ArrowUpRight, AlertCircle, RotateCcw } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatCurrency, getEffectivePrice } from "@/lib/utils";
import type { Product } from "@/types";

interface RecommendationItem {
  product: Product;
  reason: string;
}

const SAMPLE_PROMPTS = [
  "Next.js SaaS template under $50",
  "Figma design system with dashboard screens",
  "Investor pitch deck for a startup",
  "Backend API architecture e-book",
];

export function AiFinderDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [results, setResults] = useState<RecommendationItem[]>([]);

  const runSearch = async (inputQuery: string) => {
    const trimmed = inputQuery.trim();
    if (trimmed.length < 3) {
      setError("Describe what you need in at least a few words.");
      return;
    }
    setLoading(true);
    setError(null);
    setWarning(null);
    try {
      const res = await apiRequest<{
        success: boolean;
        provider: string;
        warning?: string;
        summary: string;
        data: RecommendationItem[];
      }>("/api/v1/ai/recommendations", {
        method: "POST",
        body: JSON.stringify({ query: trimmed }),
      });
      setSummary(res.summary);
      setWarning(res.warning || null);
      setProvider(res.provider || null);
      setResults(res.data || []);
    } catch (err: any) {
      setError(err.message || "Unable to fetch AI recommendations right now. Please try again.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 z-50 flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Sparkles size={18} />
                </span>
                <div>
                  <h2 className="font-heading text-base font-bold text-ink">
                    PixelMart AI Finder
                  </h2>
                  <p className="text-xs text-ink-muted">Smart asset recommendations</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
                aria-label="Close AI Finder"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSearch(query);
                }}
                className="space-y-3"
              >
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Describe your project
                </label>
                <div className="relative">
                  <textarea
                    rows={3}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g., I'm launching a fintech SaaS and need a Figma dashboard UI kit and Next.js starter under $60..."
                    className="w-full resize-none rounded-xl border border-line-strong bg-canvas p-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/10"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-white transition-colors hover:bg-accent disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Analyzing catalog...
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Recommend Assets
                    </>
                  )}
                </button>
              </form>

              {/* Quick prompts */}
              {!summary && !loading && (
                <div className="mt-6">
                  <p className="mb-2.5 text-xs font-semibold text-ink-muted">Try asking:</p>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_PROMPTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setQuery(p);
                          runSearch(p);
                        }}
                        className="cursor-pointer rounded-full border border-line bg-canvas px-3 py-1.5 text-xs text-ink-muted transition-colors hover:border-accent hover:text-accent"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Loading skeleton */}
              {loading && (
                <div className="mt-6 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-3 rounded-xl border border-line p-3">
                      <div className="h-16 w-20 shrink-0 animate-pulse rounded-lg bg-surface-subtle" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-surface-subtle" />
                        <div className="h-3 w-full animate-pulse rounded bg-surface-subtle" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-surface-subtle" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Error */}
              {error && !loading && (
                <div className="mt-5 rounded-xl border border-red-200 bg-danger-soft p-4 text-sm text-danger">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium">{error}</p>
                      <button
                        type="button"
                        onClick={() => runSearch(query)}
                        className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold underline"
                      >
                        <RotateCcw size={12} /> Try again
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Results */}
              {!loading && summary && (
                <div className="mt-6 space-y-4">
                  {warning && (
                    <div className="rounded-lg border border-amber-200 bg-warning-soft px-3 py-2 text-[11px] text-warning">
                      {warning}
                    </div>
                  )}

                  <div className="rounded-xl border border-blue-100 bg-accent-soft p-4">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-accent">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles size={12} /> Recommendation
                      </span>
                      {provider && (
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                          {provider}
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-ink">{summary}</p>
                  </div>

                  <div className="space-y-3">
                    {results.map(({ product, reason }) => {
                      const id = product.id || product._id || "";
                      const eff = getEffectivePrice(product.price, product.discountPrice);
                      return (
                        <Link
                          key={id}
                          href={`/products/${id}`}
                          onClick={onClose}
                          className="group flex gap-3.5 rounded-xl border border-line bg-surface p-3 transition-all hover:border-accent/50 hover:shadow-sm"
                        >
                          <img
                            src={product.thumbnail}
                            alt={product.name}
                            className="h-18 w-24 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="truncate font-heading text-sm font-bold text-ink group-hover:text-accent">
                                {product.name}
                              </h4>
                              <ArrowUpRight size={14} className="shrink-0 text-ink-subtle group-hover:text-accent" />
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                              {reason}
                            </p>
                            <div className="mt-2 flex items-center gap-2 text-xs">
                              <span className="font-mono font-bold text-ink">
                                {formatCurrency(eff)}
                              </span>
                              <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                                {product.fileType}
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
