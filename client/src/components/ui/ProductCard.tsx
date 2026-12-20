"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BadgeCheck, Heart, GitCompare, Star, ArrowUpRight } from "lucide-react";
import { cn, formatCurrency, getDiscountPercent, getEffectivePrice } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useCompare } from "@/context/CompareContext";
import type { Product } from "@/types";

export function ProductCard({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const { isWishlisted, toggleWishlist } = useAuth();
  const { isComparing, toggleCompare } = useCompare();

  const id = product.id || product._id || "";
  const effective = getEffectivePrice(product.price, product.discountPrice);
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const saved = isWishlisted(id);
  const comparing = isComparing(id);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-shadow duration-200 hover:border-line-strong hover:shadow-[0_12px_32px_-12px_rgba(15,23,42,0.12)]",
        className
      )}
    >
      {/* Thumbnail — uniform 16:10 aspect ratio */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
        <Link href={`/products/${id}`} className="block h-full w-full">
          <img
            src={product.thumbnail}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>

        {/* Top-left pills */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
          <span className="rounded-md bg-ink/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
            {product.fileType}
          </span>
          {discountPct > 0 && (
            <span className="rounded-md bg-success px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* Top-right action icons */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCompare(product)}
            title={comparing ? "Remove from compare" : "Compare product"}
            className={cn(
              "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-colors",
              comparing
                ? "border-accent bg-accent text-white"
                : "border-white/70 bg-white/90 text-[#0f172a] hover:bg-white dark:bg-[#0f172a]/85 dark:text-slate-100 dark:border-slate-700"
            )}
          >
            <GitCompare size={14} />
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(id)}
            title={saved ? "Remove from wishlist" : "Save to wishlist"}
            className={cn(
              "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-colors",
              saved
                ? "border-red-500 bg-red-500 text-white"
                : "border-white/70 bg-white/90 text-[#0f172a] hover:bg-white dark:bg-[#0f172a]/85 dark:text-slate-100 dark:border-slate-700"
            )}
          >
            <Heart size={14} className={saved ? "fill-current" : ""} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-accent">
            {product.categoryName || product.category}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ink">
            <Star size={13} className="fill-amber-400 text-amber-400" />
            {product.averageRating > 0 ? product.averageRating.toFixed(1) : "New"}
          </span>
        </div>

        <Link href={`/products/${id}`}>
          <h3 className="font-heading line-clamp-1 text-base font-bold text-ink transition-colors group-hover:text-accent">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
          {product.shortDescription}
        </p>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <span>by</span>
          <Link
            href={`/sellers/${product.sellerId}`}
            className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
          >
            <span className="truncate max-w-[160px]">{product.sellerName}</span>
            {product.sellerVerified && (
              <BadgeCheck size={14} className="shrink-0 text-accent" aria-label="Verified Seller" />
            )}
          </Link>
        </div>

        {/* Footer pinned to bottom for uniform height */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4 mt-5">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-lg font-bold text-ink">
              {formatCurrency(effective)}
            </span>
            {discountPct > 0 && (
              <span className="font-mono text-xs text-ink-subtle line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>
          <Link
            href={`/products/${id}`}
            className="pm-neu-btn-active inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
          >
            View Details
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
