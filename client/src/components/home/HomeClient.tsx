"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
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
import type { Category, CreatorSummary, Product, Review } from "@/types";

const QUICK_TAGS = ["Next.js", "Figma", "Dashboard", "Pitch Deck", "Icons", "E-Book"];

const ASSET_SHOWCASE = [
  {
    title: "UI Systems",
    format: "FIG · SKETCH",
    count: "Tokens & Auto-Layout",
    icon: Layers,
    img: "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=600&q=80",
    href: "/explore?category=ui-kits",
  },
  {
    title: "Source Code",
    format: "TSX · ZIP",
    count: "Production Starters",
    icon: Code2,
    img: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&q=80",
    href: "/explore?category=source-code",
  },
  {
    title: "Pitch Decks",
    format: "PPTX · KEY",
    count: "Investor-Ready Slides",
    icon: Presentation,
    img: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=600&q=80",
    href: "/explore?category=presentation-templates",
  },
  {
    title: "Illustrations",
    format: "SVG · AI",
    count: "Editorial Packs",
    icon: Palette,
    img: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=600&q=80",
    href: "/explore?category=illustrations",
  },
];

export function HomeClient() {
  const [aiOpen, setAiOpen] = useState(false);
  const [loading, setLoading] = useState(true);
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
        if (featRes.status === "fulfilled") setFeatured(featRes.value.data || []);
        if (trendRes.status === "fulfilled") setTrending(trendRes.value.data || []);
        if (recRes.status === "fulfilled") setRecent(recRes.value.data || []);
        if (creatRes.status === "fulfilled") setCreators(creatRes.value.data || []);
        if (revRes.status === "fulfilled") setReviews(revRes.value.data || []);
        if (catRes.status === "fulfilled") setCategories(catRes.value.data || []);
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
          <div className="pm-container py-14 lg:py-22">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              {/* Left Copy & Search */}
              <div className="lg:col-span-6">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-accent-soft px-3.5 py-1 text-xs font-semibold text-accent"
                >
                  <Sparkles size={13} />
                  Curated by design engineers & independent studios
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.05 }}
                  className="font-heading mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[54px]"
                >
                  Digital craft,{" "}
                  <span className="text-accent">ready to ship</span> in your next build.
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

                {/* Reusable Search Bar */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.15 }}
                  className="mt-8 max-w-xl"
                >
                  <SearchBar />
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-ink-subtle">Popular:</span>
                    {QUICK_TAGS.map((tag) => (
                      <Link
                        key={tag}
                        href={`/explore?q=${encodeURIComponent(tag)}`}
                        className="rounded-full border border-line bg-canvas px-2.5 py-1 font-medium text-ink-muted transition-colors hover:border-accent hover:text-accent"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.22 }}
                  className="mt-8 flex flex-wrap items-center gap-3"
                >
                  <Link
                    href="/explore"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-accent"
                  >
                    Explore Products
                    <ArrowRight size={15} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAiOpen(true)}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    <Sparkles size={15} className="text-accent" />
                    Ask AI Finder
                  </button>
                </motion.div>
              </div>

              {/* Right Visual Bento Showcase of Real Digital Asset Types */}
              <div className="lg:col-span-6">
                <div className="grid grid-cols-2 gap-4">
                  {ASSET_SHOWCASE.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <motion.div
                        key={item.title}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.1 + idx * 0.07 }}
                        whileHover={{ y: -4 }}
                      >
                        <Link
                          href={item.href}
                          className="group block overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_8px_28px_-14px_rgba(15,23,42,0.14)] transition-colors hover:border-accent/50"
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                            <img
                              src={item.img}
                              alt={item.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <span className="absolute bottom-2.5 left-2.5 rounded-md bg-ink/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                              {item.format}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 p-3.5">
                            <div>
                              <h3 className="font-heading text-sm font-bold text-ink group-hover:text-accent">
                                {item.title}
                              </h3>
                              <p className="text-[11px] text-ink-muted">{item.count}</p>
                            </div>
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-ink-muted group-hover:bg-accent-soft group-hover:text-accent">
                              <Icon size={15} />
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
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
                  >
                    <span>{cat.name}</span>
                    {typeof cat.productCount === "number" && (
                      <span className="font-mono text-[10px] opacity-65">{cat.productCount}</span>
                    )}
                  </Link>
                ))}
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
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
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
          ) : featured.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.slice(0, 6).map((product, i) => (
                <Reveal key={product.id} delay={i * 0.04} className="h-full">
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center text-sm text-ink-muted">
              No featured products available yet. Connect your MongoDB database and run the seed
              script to populate the catalog.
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
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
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
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-accent"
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
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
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
                      <div className="flex items-center gap-2.5 min-w-0">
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
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
                  >
                    Become a Seller
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    href="/explore"
                    className="inline-flex h-11 items-center rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-white transition-colors hover:border-white"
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
