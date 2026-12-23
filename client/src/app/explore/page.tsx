"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  Sparkles,
  RotateCcw,
  SearchX,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CompareBar } from "@/components/layout/CompareBar";
import { AiFinderDrawer } from "@/components/ai/AiFinderDrawer";
import { SearchBar } from "@/components/search/SearchBar";
import { ProductCard } from "@/components/ui/ProductCard";
import { Pagination } from "@/components/ui/Pagination";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { apiRequest } from "@/lib/api";
import {
  SHOWCASE_CATEGORIES,
  SHOWCASE_FILE_TYPES,
  queryShowcaseProducts,
} from "@/lib/showcase-data";
import type { Category, PaginationMeta, Product } from "@/types";

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [aiOpen, setAiOpen] = useState(false);

  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "all";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const rating = searchParams.get("rating") || "";
  const fileType = searchParams.get("fileType") || "all";
  const sort = searchParams.get("sort") || "newest";
  const page = Number(searchParams.get("page") || "1") || 1;

  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    pageSize: 6,
    totalPages: 1,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [fileTypes, setFileTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [localMin, setLocalMin] = useState(minPrice);
  const [localMax, setLocalMax] = useState(maxPrice);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    setLocalMin(minPrice);
    setLocalMax(maxPrice);
  }, [minPrice, maxPrice]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([k, v]) => {
        if (!v || v === "all") next.delete(k);
        else next.set(k, v);
      });
      if (resetPage && !("page" in updates)) {
        next.delete("page");
      }
      const qs = next.toString();
      router.push(qs ? `/explore?${qs}` : "/explore", { scroll: false });
    },
    [router, searchParams]
  );

  const resetAllFilters = () => {
    router.push("/explore");
  };

  // Load filter metadata once (with graceful showcase fallback when DB isn't connected yet)
  useEffect(() => {
    Promise.allSettled([
      apiRequest<{ data: Category[] }>("/api/v1/categories"),
      apiRequest<{ data: string[] }>("/api/v1/products/file-types"),
    ]).then(([catRes, ftRes]) => {
      const liveCats = catRes.status === "fulfilled" ? catRes.value.data || [] : [];
      const liveTypes = ftRes.status === "fulfilled" ? ftRes.value.data || [] : [];
      setCategories(liveCats.length > 0 ? liveCats : SHOWCASE_CATEGORIES);
      setFileTypes(liveTypes.length > 0 ? liveTypes : SHOWCASE_FILE_TYPES);
    });
  }, []);

  // Load products dynamically from backend whenever URL query changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category && category !== "all") params.set("category", category);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (rating) params.set("rating", rating);
    if (fileType && fileType !== "all") params.set("fileType", fileType);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "6");

    apiRequest<{ data: Product[]; pagination: PaginationMeta }>(
      `/api/v1/products?${params.toString()}`
    )
      .then((res) => {
        if (!active) return;
        setIsPreviewMode(false);
        setProducts(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      })
      .catch(() => {
        if (!active) return;
        const preview = queryShowcaseProducts({
          q,
          category,
          minPrice,
          maxPrice,
          rating,
          fileType,
          sort,
          page,
          limit: 6,
        });
        setIsPreviewMode(true);
        setProducts(preview.data);
        setPagination(preview.pagination);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, category, minPrice, maxPrice, rating, fileType, sort, page]);

  const hasActiveFilters = Boolean(
    q || (category && category !== "all") || minPrice || maxPrice || rating || (fileType && fileType !== "all")
  );

  const filterPanel = (
    <div className="space-y-6 rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <h2 className="font-heading text-sm font-bold text-ink">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            <RotateCcw size={12} /> Reset
          </button>
        )}
      </div>

      {/* Category */}
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Category
        </label>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParams({ category: "all" })}
            className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
              category === "all"
                ? "bg-ink font-semibold text-white"
                : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => updateParams({ category: cat.slug })}
              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                category === cat.slug
                  ? "bg-ink font-semibold text-white"
                  : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
              }`}
            >
              <span className="truncate">{cat.name}</span>
              {typeof cat.productCount === "number" && (
                <span className="font-mono text-[11px] opacity-70">{cat.productCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Price Range ($)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={localMin}
            onChange={(e) => setLocalMin(e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-canvas px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={localMax}
            onChange={(e) => setLocalMax(e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-canvas px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() =>
            updateParams({
              minPrice: localMin || null,
              maxPrice: localMax || null,
            })
          }
          className="mt-2 h-8 w-full cursor-pointer rounded-lg border border-line-strong bg-surface text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
        >
          Apply Price
        </button>
      </div>

      {/* Rating */}
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Minimum Rating
        </label>
        <select
          value={rating}
          onChange={(e) => updateParams({ rating: e.target.value || null })}
          className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
        >
          <option value="">Any rating</option>
          <option value="4.5">4.5★ & up</option>
          <option value="4">4.0★ & up</option>
          <option value="3">3.0★ & up</option>
        </select>
      </div>

      {/* File Type */}
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
          File Type
        </label>
        <select
          value={fileType}
          onChange={(e) => updateParams({ fileType: e.target.value })}
          className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
        >
          <option value="all">All Formats</option>
          {fileTypes.map((ft) => (
            <option key={ft} value={ft}>
              {ft}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar onOpenAi={() => setAiOpen(true)} />

      <main className="flex-1">
        {/* Top Banner */}
        <section className="relative overflow-hidden border-b border-line bg-surface pm-grid-bg">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-10 h-64 w-64 rounded-full bg-sky-300/20 blur-3xl dark:bg-sky-500/12"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-0 h-56 w-56 rounded-full bg-violet-300/18 blur-3xl dark:bg-violet-600/12"
          />
          <div className="pm-container relative z-10 py-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                  Digital Marketplace
                </p>
                <h1 className="font-heading mt-1.5 text-3xl font-bold text-ink sm:text-4xl">
                  Explore Products
                </h1>
                <p className="mt-2 max-w-xl text-sm text-ink-muted">
                  Browse approved templates, UI kits, code starters, illustrations, and e-books.
                  Every filter and search runs live on our MongoDB backend.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 self-start rounded-xl border border-blue-200 bg-accent-soft px-4 text-xs font-semibold text-accent transition-colors hover:bg-blue-100 lg:self-auto"
              >
                <Sparkles size={14} />
                Need help choosing? Ask AI Finder
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex-1">
                <SearchBar
                  initialValue={q}
                  variant="ice"
                  size="md"
                  onSearch={(kw) => updateParams({ q: kw || null })}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMobileFilters((v) => !v)}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-xs font-semibold text-ink lg:hidden"
                >
                  <SlidersHorizontal size={14} />
                  Filters
                </button>
                <select
                  value={sort}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  aria-label="Sort products"
                  className="h-11 rounded-xl border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                >
                  <option value="newest">Recently Added</option>
                  <option value="popular">Best Selling / Popular</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Main Grid */}
        <section className="pm-container py-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Sidebar */}
            <aside className={`lg:col-span-3 ${showMobileFilters ? "block" : "hidden lg:block"}`}>
              <div className="sticky top-22">{filterPanel}</div>
            </aside>

            {/* Results */}
            <div className="lg:col-span-9">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="text-sm text-ink-muted">
                    Showing{" "}
                    <span className="font-mono font-bold text-ink">{products.length}</span> of{" "}
                    <span className="font-mono font-bold text-ink">{pagination.total}</span>{" "}
                    approved assets
                    {q && (
                      <span>
                        {" "}
                        for <strong className="text-ink">&ldquo;{q}&rdquo;</strong>
                      </span>
                    )}
                  </p>
                  {isPreviewMode && (
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300">
                      Preview Catalog
                    </span>
                  )}
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="cursor-pointer text-xs font-semibold text-accent hover:underline"
                  >
                    Clear all filters
                  </button>
                )}
              </div>

              {/* Active removable filter chips */}
              {hasActiveFilters && (
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  {q && (
                    <button
                      type="button"
                      onClick={() => updateParams({ q: null })}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300"
                    >
                      Search: {q} <X size={12} />
                    </button>
                  )}
                  {category && category !== "all" && (
                    <button
                      type="button"
                      onClick={() => updateParams({ category: null })}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300"
                    >
                      Category: {categories.find((c) => c.slug === category)?.name || category}{" "}
                      <X size={12} />
                    </button>
                  )}
                  {(minPrice || maxPrice) && (
                    <button
                      type="button"
                      onClick={() => updateParams({ minPrice: null, maxPrice: null })}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                    >
                      Price: ${minPrice || "0"} – ${maxPrice || "Any"} <X size={12} />
                    </button>
                  )}
                  {rating && (
                    <button
                      type="button"
                      onClick={() => updateParams({ rating: null })}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
                    >
                      Rating: {rating}★+ <X size={12} />
                    </button>
                  )}
                  {fileType && fileType !== "all" && (
                    <button
                      type="button"
                      onClick={() => updateParams({ fileType: null })}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      Format: {fileType} <X size={12} />
                    </button>
                  )}
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-18 text-center">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-subtle text-ink-muted">
                    <SearchX size={26} />
                  </span>
                  <h3 className="font-heading mt-4 text-lg font-bold text-ink">
                    No matching products found
                  </h3>
                  <p className="mt-2 max-w-md text-sm text-ink-muted">
                    Try adjusting your search keyword, expanding your price range, or clearing
                    active filters to browse the full catalog.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
                    >
                      <RotateCcw size={14} />
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiOpen(true)}
                      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-surface px-5 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                    >
                      <Sparkles size={14} />
                      Try AI Finder
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {products.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>

                  {/* Pagination */}
                  <Pagination
                    className="mt-10"
                    pagination={pagination}
                    label="approved assets"
                    onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
                  />
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <CompareBar />
      <AiFinderDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading marketplace catalog...
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
