"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ShieldCheck,
  Zap,
  Sparkles,
  FileCheck2,
  TrendingUp,
  Compass,
  Download,
  CreditCard,
  Layers,
  Code2,
  Palette,
  Presentation,
  BookOpen,
  Star,
  LayoutGrid,
  Shapes,
  Flame,
  Info,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CompareBar } from "@/components/layout/CompareBar";
import { AiFinderDrawer } from "@/components/ai/AiFinderDrawer";
import { SearchBar } from "@/components/search/SearchBar";
import { ProductCard } from "@/components/ui/ProductCard";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { Reveal } from "@/components/ui/MotionWrap";
import { Stars } from "@/components/ui/Stars";
import { apiRequest } from "@/lib/api";
import {
  SHOWCASE_CATEGORIES,
  SHOWCASE_CREATORS,
  SHOWCASE_PRODUCTS,
  SHOWCASE_REVIEWS,
} from "@/lib/showcase-data";
import type { Category, CreatorSummary, Product, Review } from "@/types";

const POPULAR_LINKS = [
  {
    label: "Next.js",
    href: "/explore?q=nextjs",
    icon: Code2,
    pillClass:
      "border-sky-200/90 bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white hover:border-sky-600 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-white",
  },
  {
    label: "Figma UI",
    href: "/explore?category=ui-kits",
    icon: LayoutGrid,
    pillClass:
      "border-violet-200/90 bg-violet-50 text-violet-700 hover:bg-violet-600 hover:text-white hover:border-violet-600 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500 dark:hover:text-white",
  },
  {
    label: "Dashboard",
    href: "/explore?q=dashboard",
    icon: TrendingUp,
    pillClass:
      "border-emerald-200/90 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500 dark:hover:text-white",
  },
  {
    label: "Pitch Deck",
    href: "/explore?category=presentation-templates",
    icon: Presentation,
    pillClass:
      "border-amber-200/90 bg-amber-50 text-amber-700 hover:bg-amber-500 hover:text-white hover:border-amber-500 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500 dark:hover:text-white",
  },
  {
    label: "Icons",
    href: "/explore?category=graphics-icons",
    icon: Shapes,
    pillClass:
      "border-rose-200/90 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500 dark:hover:text-white",
  },
  {
    label: "E-Book",
    href: "/explore?category=e-books",
    icon: BookOpen,
    pillClass:
      "border-cyan-200/90 bg-cyan-50 text-cyan-700 hover:bg-cyan-600 hover:text-white hover:border-cyan-600 dark:border-cyan-500/35 dark:bg-cyan-500/15 dark:text-cyan-300 dark:hover:bg-cyan-500 dark:hover:text-white",
  },
  {
    label: "Source Code",
    href: "/explore?category=source-code",
    icon: Layers,
    pillClass:
      "border-indigo-200/90 bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500 dark:hover:text-white",
  },
];

const ASSET_SHOWCASE = [
  {
    title: "UI Systems",
    format: "FIG · SKETCH",
    subtitle: "Tokens & Auto-Layout",
    stat: "4.9★ · 2 Kits",
    priceFrom: "From $52",
    accentBorder: "hover:border-blue-400/70 dark:hover:border-blue-400/60",
    accentBadge: "bg-gradient-to-br from-blue-600 to-violet-600 text-white",
    glowClass: "from-blue-500/20 via-indigo-500/10 to-transparent",
    icon: Layers,
    img: "/images/showcase/ui-systems.jpg",
    href: "/explore?category=ui-kits",
  },
  {
    title: "Source Code",
    format: "TSX · ZIP",
    subtitle: "Production Starters",
    stat: "4.9★ · Full-Stack",
    priceFrom: "From $36",
    accentBorder: "hover:border-emerald-400/70 dark:hover:border-emerald-400/60",
    accentBadge: "bg-gradient-to-br from-emerald-500 to-cyan-600 text-white",
    glowClass: "from-emerald-500/20 via-cyan-500/10 to-transparent",
    icon: Code2,
    img: "/images/showcase/source-code.jpg",
    href: "/explore?category=source-code",
  },
  {
    title: "Pitch Decks",
    format: "PPTX · KEY",
    subtitle: "Investor-Ready Slides",
    stat: "4.9★ · 64 Slides",
    priceFrom: "From $29",
    accentBorder: "hover:border-amber-400/70 dark:hover:border-amber-400/60",
    accentBadge: "bg-gradient-to-br from-amber-500 to-rose-500 text-white",
    glowClass: "from-amber-500/20 via-rose-500/10 to-transparent",
    icon: Presentation,
    img: "/images/showcase/pitch-decks.jpg",
    href: "/explore?category=presentation-templates",
  },
  {
    title: "Illustrations",
    format: "SVG · AI",
    subtitle: "Editorial & 3D Packs",
    stat: "4.8★ · 48 Scenes",
    priceFrom: "From $34",
    accentBorder: "hover:border-violet-400/70 dark:hover:border-violet-400/60",
    accentBadge: "bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white",
    glowClass: "from-violet-500/20 via-fuchsia-500/10 to-transparent",
    icon: Palette,
    img: "/images/showcase/illustrations.jpg",
    href: "/explore?category=illustrations",
  },
];

export function HomeClient() {
  const [aiOpen, setAiOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);
  const [creators, setCreators] = useState<CreatorSummary[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [featRes, trendRes, recRes, creatRes, revRes, catRes] = await Promise.allSettled([
          apiRequest<{ data: Product[] }>("/api/v1/products/featured"),
          apiRequest<{ data: Product[] }>("/api/v1/products/trending?limit=4"),
          apiRequest<{ data: Product[] }>("/api/v1/products/recent?limit=4"),
          apiRequest<{ data: CreatorSummary[] }>("/api/v1/users/creators/featured?limit=4"),
          apiRequest<{ data: Review[] }>("/api/v1/reviews/featured?limit=6"),
          apiRequest<{ data: Category[] }>("/api/v1/categories"),
        ]);

        if (!active) return;

        const liveFeatured = featRes.status === "fulfilled" ? featRes.value.data || [] : [];
        const liveTrending = trendRes.status === "fulfilled" ? trendRes.value.data || [] : [];
        const liveRecent = recRes.status === "fulfilled" ? recRes.value.data || [] : [];
        const liveCreators = creatRes.status === "fulfilled" ? creatRes.value.data || [] : [];
        const liveReviews = revRes.status === "fulfilled" ? revRes.value.data || [] : [];
        const liveCats = catRes.status === "fulfilled" ? catRes.value.data || [] : [];

        const usingFallback = liveFeatured.length === 0;
        setIsPreviewMode(usingFallback);

        setFeatured(liveFeatured.length > 0 ? liveFeatured : SHOWCASE_PRODUCTS.slice(0, 6));
        setTrending(
          liveTrending.length > 0
            ? liveTrending
            : [...SHOWCASE_PRODUCTS].sort((a, b) => b.totalSales - a.totalSales).slice(0, 4)
        );
        setRecent(
          liveRecent.length > 0
            ? liveRecent
            : [...SHOWCASE_PRODUCTS]
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .slice(0, 4)
        );
        setCreators(liveCreators.length > 0 ? liveCreators : SHOWCASE_CREATORS);
        setReviews(liveReviews.length > 0 ? liveReviews : SHOWCASE_REVIEWS);
        setCategories(liveCats.length > 0 ? liveCats : SHOWCASE_CATEGORIES);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar onOpenAi={() => setAiOpen(true)} />

      <main className="flex-1">
        {/* ================= HERO ================= */}
        <section className="relative overflow-hidden border-b border-line bg-surface pm-grid-bg">
          {/* Subtle atmospheric glacial & violet backdrop halos */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-500/18"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 -bottom-24 h-96 w-96 rounded-full bg-violet-300/25 blur-3xl dark:bg-violet-600/18"
          />

          <div className="pm-container relative z-10 py-14 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              {/* Left Copy & Glacial Ice Search */}
              <div className="lg:col-span-6">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50/90 px-3.5 py-1.5 text-xs font-semibold text-sky-700 shadow-xs dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300"
                >
                  <Sparkles size={13} className="text-blue-600 dark:text-cyan-300" />
                  <span>Curated by design engineers & independent studios</span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.05 }}
                  className="font-heading mt-5 text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[56px]"
                >
                  Digital craft,{" "}
                  <span className="bg-gradient-to-r from-sky-600 via-blue-600 to-violet-600 bg-clip-text text-transparent dark:from-sky-400 dark:via-blue-400 dark:to-violet-400">
                    ready to ship
                  </span>{" "}
                  in your next build.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.1 }}
                  className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-[17px]"
                >
                  Discover production-tested website templates, Figma UI kits, source code
                  starters, illustrations, and pitch decks from verified creators worldwide.
                </motion.p>

                {/* Glacial Ice Search Bar surrounded by Snow, Mist & Dew */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.15 }}
                  className="mt-8 max-w-xl"
                >
                  <SearchBar variant="ice" size="lg" />

                  {/* Colorful Popular Category Links — every link returns real matching assets */}
                  <div className="mt-5">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                      <Flame size={12} className="text-amber-500" />
                      <span>Popular Searches</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {POPULAR_LINKS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.label}
                            href={item.href}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${item.pillClass}`}
                          >
                            <Icon size={12} />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.22 }}
                  className="mt-8 flex flex-wrap items-center gap-3.5"
                >
                  <Link
                    href="/explore"
                    className="pm-neu-btn-active inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold"
                  >
                    Explore Products
                    <ArrowRight size={15} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAiOpen(true)}
                    className="pm-neu-btn inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold"
                  >
                    <Sparkles size={15} className="text-violet-500" />
                    Ask AI Finder
                  </button>
                </motion.div>

                {/* Marketplace Trust Metrics */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.28 }}
                  className="mt-8 flex flex-wrap items-center gap-6 border-t border-line pt-6 text-xs"
                >
                  <div>
                    <p className="font-mono text-base font-bold text-ink">12+ Suites</p>
                    <p className="text-ink-subtle">Curated Categories</p>
                  </div>
                  <div className="h-7 w-px bg-line" />
                  <div>
                    <p className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                      90% Share
                    </p>
                    <p className="text-ink-subtle">To Independent Creators</p>
                  </div>
                  <div className="h-7 w-px bg-line" />
                  <div>
                    <p className="font-mono text-base font-bold text-blue-600 dark:text-blue-400">
                      4.9 ★ Avg
                    </p>
                    <p className="text-ink-subtle">Verified Buyer Reviews</p>
                  </div>
                </motion.div>
              </div>

              {/* Right Visual Bento Showcase of Eye-Catching Digital Asset Types */}
              <div className="lg:col-span-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {ASSET_SHOWCASE.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <motion.div
                        key={item.title}
                        initial={{ opacity: 0, y: 22 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.1 + idx * 0.08 }}
                        whileHover={{ y: -6, scale: 1.015 }}
                      >
                        <Link
                          href={item.href}
                          className={`group relative block overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_14px_34px_-16px_rgba(15,23,42,0.18)] transition-all duration-300 dark:shadow-[0_14px_36px_-14px_rgba(0,0,0,0.65)] ${item.accentBorder}`}
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                            <img
                              src={item.img}
                              alt={item.title}
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                            />
                            {/* Soft bottom gradient for crisp badge legibility */}
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${item.glowClass} opacity-60 transition-opacity group-hover:opacity-85`}
                            />
                            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300 backdrop-blur-md">
                              <Star size={10} className="fill-amber-400 text-amber-400" />
                              {item.stat.split(" · ")[0]}
                            </span>
                            <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-slate-950/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                              {item.format}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3 p-4">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h3 className="font-heading truncate text-sm font-bold text-ink transition-colors group-hover:text-accent">
                                  {item.title}
                                </h3>
                                <ArrowUpRight
                                  size={13}
                                  className="shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                                />
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                                {item.subtitle} ·{" "}
                                <span className="font-mono font-semibold text-ink">
                                  {item.priceFrom}
                                </span>
                              </p>
                            </div>
                            <span
                              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform duration-300 group-hover:scale-110 ${item.accentBadge}`}
                            >
                              <Icon size={16} />
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Category Strip */}
            {categories.length > 0 && (
              <div className="mt-12 flex items-center gap-2 overflow-x-auto border-t border-line pt-6 pb-1">
                <span className="mr-2 shrink-0 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Browse Categories
                </span>
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/explore?category=${encodeURIComponent(cat.slug)}`}
                    className="pm-neu-btn inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <span>{cat.name}</span>
                    {typeof cat.productCount === "number" && (
                      <span className="rounded-full bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] text-accent">
                        {cat.productCount}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}

            {isPreviewMode && !loading && (
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-sky-50/80 px-3.5 py-1 text-[11px] font-medium text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/12 dark:text-sky-200">
                <Info size={12} />
                <span>
                  Preview catalog active — connect MongoDB Atlas on the backend to switch seamlessly
                  to live database listings.
                </span>
              </div>
            )}
          </div>
        </section>

        {/* ================= FEATURED PRODUCTS (6 LIMIT) ================= */}
        <section className="pm-container py-18">
          <Reveal>
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                  Editor&apos;s Selection
                </p>
                <h2 className="font-heading mt-2 text-3xl font-bold text-ink">
                  Featured Products
                </h2>
                <p className="mt-2 max-w-xl text-sm text-ink-muted">
                  Hand-picked approved assets showcasing clean architecture, crisp typography, and
                  verified customer satisfaction.
                </p>
              </div>
              <Link
                href="/explore"
                className="pm-neu-btn inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-xs font-semibold"
              >
                View All Assets
                <ArrowRight size={14} />
              </Link>
            </div>
          </Reveal>

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.slice(0, 6).map((product, i) => (
                <Reveal key={product.id} delay={i * 0.04} className="h-full">
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          )}
        </section>

        {/* ================= TRENDING PRODUCTS ================= */}
        <section className="border-y border-line bg-surface py-18">
          <div className="pm-container">
            <Reveal>
              <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent">
                    <TrendingUp size={14} /> Best Selling
                  </p>
                  <h2 className="font-heading mt-2 text-3xl font-bold text-ink">
                    Trending This Month
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-ink-muted">
                    Ranked dynamically by verified customer sales across the PixelMart catalog.
                  </p>
                </div>
                <Link
                  href="/explore?sort=popular"
                  className="pm-neu-btn inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-xs font-semibold"
                >
                  See Best Sellers
                  <ArrowRight size={14} />
                </Link>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {loading
                ? [1, 2, 3, 4].map((i) => <ProductCardSkeleton key={i} />)
                : trending.map((product, i) => (
                    <Reveal key={product.id} delay={i * 0.05} className="h-full">
                      <ProductCard product={product} />
                    </Reveal>
                  ))}
            </div>
          </div>
        </section>

        {/* ================= FEATURED CREATORS ================= */}
        <section className="pm-container py-18">
          <Reveal>
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                  Independent Studios
                </p>
                <h2 className="font-heading mt-2 text-3xl font-bold text-ink">
                  Featured Creators
                </h2>
                <p className="mt-2 max-w-xl text-sm text-ink-muted">
                  Meet the vetted designers, engineers, and art directors shipping original tools on
                  PixelMart.
                </p>
              </div>
              <Link
                href="/become-a-seller"
                className="pm-neu-btn-active inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-xs font-semibold"
              >
                Open Your Store
                <ArrowRight size={14} />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {creators.map((creator, i) => (
              <Reveal key={creator.id} delay={i * 0.05} className="h-full">
                <Link
                  href={`/sellers/${creator.id}`}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-6 transition-all hover:border-line-strong hover:shadow-[0_12px_28px_-14px_rgba(15,23,42,0.12)]"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={
                        creator.image ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name)}&background=0F172A&color=fff`
                      }
                      alt={creator.storeName || creator.name}
                      className="h-14 w-14 shrink-0 rounded-2xl border border-line object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-heading truncate text-base font-bold text-ink group-hover:text-accent">
                          {creator.storeName || creator.name}
                        </h3>
                        {creator.sellerVerified && (
                          <BadgeCheck size={16} className="shrink-0 text-accent" />
                        )}
                      </div>
                      <p className="truncate text-xs text-ink-muted">
                        {creator.location || "Independent Creator"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {creator.bio || "Digital product creator sharing carefully crafted assets."}
                  </p>
                  <div className="mt-auto grid grid-cols-2 gap-2 border-t border-line pt-4 mt-5">
                    <div>
                      <p className="font-mono text-base font-bold text-ink">
                        {creator.publishedProducts}
                      </p>
                      <p className="text-[11px] text-ink-subtle">Published Assets</p>
                    </div>
                    <div>
                      <p className="font-mono text-base font-bold text-ink">
                        {creator.averageRating > 0 ? `${creator.averageRating.toFixed(1)}★` : "New"}
                      </p>
                      <p className="text-[11px] text-ink-subtle">Avg. Rating</p>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ================= WHY CHOOSE PIXELMART ================= */}
        <section className="border-y border-line bg-surface-subtle/60 py-18">
          <div className="pm-container">
            <Reveal>
              <div className="mx-auto mb-12 max-w-2xl text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                  Built for Trust
                </p>
                <h2 className="font-heading mt-2 text-3xl font-bold text-ink">
                  Why Choose PixelMart
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  Every product is manually reviewed, priced transparently, and delivered through
                  authenticated private download pipelines.
                </p>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: ShieldCheck,
                  title: "Verified Checkout",
                  desc: "Payments are initiated and verified server-side through Stripe with full order receipts and audit logs.",
                },
                {
                  icon: Zap,
                  title: "Instant Private Downloads",
                  desc: "Access licensed source files immediately after purchase from your dashboard with version update alerts.",
                },
                {
                  icon: FileCheck2,
                  title: "Transparent Product Specs",
                  desc: "Clear file formats, sizes, software requirements, and verified purchaser reviews before you buy.",
                },
                {
                  icon: BookOpen,
                  title: "90% Creator Share",
                  desc: "Fair economics with automated 10% platform commission, real-time sales charts, and verified badges.",
                },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delay={i * 0.05} className="h-full">
                    <div className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <Icon size={20} />
                      </span>
                      <h3 className="font-heading mt-5 text-base font-bold text-ink">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= RECENTLY ADDED (EXTRA SECTION 1) ================= */}
        {recent.length > 0 && (
          <section className="pm-container py-18">
            <Reveal>
              <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                    Fresh Releases
                  </p>
                  <h2 className="font-heading mt-2 text-3xl font-bold text-ink">
                    Recently Added Assets
                  </h2>
                </div>
                <Link
                  href="/explore?sort=newest"
                  className="pm-neu-btn inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-xs font-semibold"
                >
                  Browse Latest
                  <ArrowRight size={14} />
                </Link>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {recent.map((product, i) => (
                <Reveal key={product.id} delay={i * 0.04} className="h-full">
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ================= CUSTOMER REVIEWS ================= */}
        <section className="border-y border-line bg-surface py-18">
          <div className="pm-container">
            <Reveal>
              <div className="mx-auto mb-12 max-w-2xl text-center">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent">
                  <Star size={13} className="fill-amber-400 text-amber-400" /> Verified Feedback
                </p>
                <h2 className="font-heading mt-2 text-3xl font-bold text-ink">
                  Trusted by Builders & Teams
                </h2>
                <p className="mt-2 text-sm text-ink-muted">
                  Real reviews submitted strictly by verified purchasers inside PixelMart.
                </p>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 6).map((review, i) => (
                <Reveal key={review.id} delay={i * 0.04} className="h-full">
                  <article className="flex h-full flex-col rounded-2xl border border-line bg-canvas p-6">
                    <Stars rating={review.rating} size={15} />
                    <p className="mt-4 flex-1 text-sm leading-relaxed text-ink">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <img
                          src={
                            review.buyerImage ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(review.buyerName)}&background=1D4ED8&color=fff`
                          }
                          alt={review.buyerName}
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">{review.buyerName}</p>
                          <Link
                            href={`/products/${review.productId}`}
                            className="block truncate text-[11px] font-medium text-accent hover:underline"
                          >
                            {review.productName}
                          </Link>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
                        Verified
                      </span>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ================= HOW IT WORKS + BECOME A SELLER CTA (EXTRA SECTION 2) ================= */}
        <section className="pm-container py-18">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* How It Works */}
            <Reveal className="lg:col-span-7">
              <div className="h-full rounded-3xl border border-line bg-surface p-8 sm:p-10">
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                  How It Works
                </p>
                <h2 className="font-heading mt-2 text-2xl font-bold text-ink sm:text-3xl">
                  From discovery to download in three steps
                </h2>
                <div className="mt-8 space-y-6">
                  {[
                    {
                      step: "01",
                      icon: Compass,
                      title: "Discover or ask AI Finder",
                      desc: "Filter by format, price, or rating — or describe your build to our AI recommender for instant matched assets.",
                    },
                    {
                      step: "02",
                      icon: CreditCard,
                      title: "Secure Stripe checkout",
                      desc: "Apply coupon codes at checkout and complete your order through Stripe with instant backend verification.",
                    },
                    {
                      step: "03",
                      icon: Download,
                      title: "Download & receive updates",
                      desc: "Grab your private asset package immediately and receive alerts whenever the creator ships a new version.",
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.step} className="flex items-start gap-4">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-subtle font-mono text-sm font-bold text-ink">
                          {item.step}
                        </span>
                        <div>
                          <h3 className="font-heading flex items-center gap-2 text-base font-bold text-ink">
                            <Icon size={16} className="text-accent" />
                            {item.title}
                          </h3>
                          <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            {/* Creator CTA */}
            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-3xl bg-ink p-8 text-white sm:p-10">
                <div>
                  <span className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                    For Independent Creators
                  </span>
                  <h2 className="font-heading mt-5 text-2xl font-bold leading-tight sm:text-3xl">
                    Keep 90% of every digital asset you sell.
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-zinc-400">
                    Apply to become a PixelMart creator in minutes. Upload templates, UI kits, code
                    packages, or e-books, track verified sales in real time, and earn a Verified
                    Creator badge.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/become-a-seller"
                    className="pm-neu-btn-active inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold"
                  >
                    Become a Seller
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    href="/explore"
                    className="inline-flex h-11 items-center rounded-full border border-zinc-700 px-5 text-sm font-semibold text-white transition-colors hover:border-white"
                  >
                    Browse Catalog
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
      <CompareBar />
      <AiFinderDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
