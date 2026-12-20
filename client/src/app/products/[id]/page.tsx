"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  BadgeCheck,
  ShoppingBag,
  Zap,
  Heart,
  GitCompare,
  FileArchive,
  HardDrive,
  Calendar,
  Monitor,
  ShieldCheck,
  Download,
  Star,
  Pencil,
  Trash2,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { PublicShell } from "@/components/layout/PublicShell";
import { Stars } from "@/components/ui/Stars";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useCompare } from "@/context/CompareContext";
import { apiRequest, downloadProtectedProduct } from "@/lib/api";
import { SHOWCASE_PRODUCTS, SHOWCASE_REVIEWS } from "@/lib/showcase-data";
import {
  formatCurrency,
  formatDate,
  getDiscountPercent,
  getEffectivePrice,
} from "@/lib/utils";
import type { Product, Review } from "@/types";

export default function ProductDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const productId = String(params?.id || "");
  const { user, isAuthenticated, toggleWishlist, isWishlisted } = useAuth();
  const { addItem, hasItem } = useCart();
  const { toggleCompare, isComparing } = useCompare();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeImage, setActiveImage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    try {
      const pRes = await apiRequest<{ data: Product }>(`/api/v1/products/${productId}`);
      setProduct(pRes.data);
      setActiveImage(pRes.data.thumbnail);
      const actualId = pRes.data.id || productId;
      const rRes = await apiRequest<{ data: Review[] }>(`/api/v1/reviews/product/${actualId}`);
      setReviews(rRes.data || []);
    } catch (err: any) {
      const fallback = SHOWCASE_PRODUCTS.find(
        (p) => p.id === productId || p.slug === productId
      );
      if (fallback) {
        setProduct(fallback);
        setActiveImage(fallback.thumbnail);
        setReviews(SHOWCASE_REVIEWS.filter((r) => r.productId === fallback.id));
      } else {
        setError(err.message || "Product not found.");
      }
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadData();
  }, [loadData, user?.id]);

  if (loading) {
    return (
      <PublicShell>
        <div className="pm-container py-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="aspect-[16/10] animate-pulse rounded-2xl bg-surface-subtle" />
              <div className="flex gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 w-28 animate-pulse rounded-xl bg-surface-subtle" />
                ))}
              </div>
            </div>
            <div className="space-y-4 lg:col-span-5">
              <div className="h-8 w-3/4 animate-pulse rounded bg-surface-subtle" />
              <div className="h-20 w-full animate-pulse rounded bg-surface-subtle" />
              <div className="h-44 w-full animate-pulse rounded-2xl bg-surface-subtle" />
            </div>
          </div>
        </div>
      </PublicShell>
    );
  }

  if (error || !product) {
    return (
      <PublicShell>
        <div className="pm-container py-24 text-center">
          <h1 className="font-heading text-2xl font-bold text-ink">Product Unavailable</h1>
          <p className="mt-2 text-sm text-ink-muted">{error || "We could not find this asset."}</p>
          <Link
            href="/explore"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
          >
            <ArrowLeft size={14} /> Back to Explore
          </Link>
        </div>
      </PublicShell>
    );
  }

  const pid = product.id || product._id || "";
  const effective = getEffectivePrice(product.price, product.discountPrice);
  const discountAmt = Math.max(0, product.price - effective);
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const allImages = Array.from(new Set([product.thumbnail, ...(product.previewImages || [])]));
  const isOwner = Boolean(user && user.id === product.sellerId);
  const myExistingReview = user ? reviews.find((r) => r.buyerId === user.id) : undefined;
  const canCreateReview = Boolean(
    isAuthenticated && product.hasPurchased && !isOwner && !myExistingReview
  );

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast.info("Please log in to add products to your cart.");
      router.push(`/login?redirect=${encodeURIComponent(`/products/${pid}`)}`);
      return;
    }
    if (isOwner) {
      toast.error("You cannot purchase your own product.");
      return;
    }
    addItem(product);
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      toast.info("Please log in to purchase this digital asset.");
      router.push(`/login?redirect=${encodeURIComponent(`/checkout?buy=${pid}`)}`);
      return;
    }
    if (isOwner) {
      toast.error("You cannot purchase your own product.");
      return;
    }
    addItem(product);
    router.push("/checkout");
  };

  const handleDownload = async () => {
    try {
      await downloadProtectedProduct(pid, `${product.slug}.txt`);
      toast.success("Download started.");
    } catch (err: any) {
      toast.error(err.message || "Could not download file.");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 8) {
      toast.error("Please write at least 8 characters in your review.");
      return;
    }
    setSubmittingReview(true);
    try {
      if (editingReviewId) {
        await apiRequest(`/api/v1/reviews/${editingReviewId}`, {
          method: "PATCH",
          body: JSON.stringify({ rating, comment: comment.trim() }),
        });
        toast.success("Review updated successfully.");
      } else {
        await apiRequest("/api/v1/reviews", {
          method: "POST",
          body: JSON.stringify({ productId: pid, rating, comment: comment.trim() }),
        });
        toast.success("Thank you for reviewing this asset!");
      }
      setEditingReviewId(null);
      setComment("");
      setRating(5);
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Could not submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    const confirm = await Swal.fire({
      title: "Delete your review?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b91c1c",
      confirmButtonText: "Delete",
    });
    if (!confirm.isConfirmed) return;
    try {
      await apiRequest(`/api/v1/reviews/${reviewId}`, { method: "DELETE" });
      toast.success("Review deleted.");
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete review.");
    }
  };

  return (
    <PublicShell>
      <div className="pm-container py-10">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-xs text-ink-muted">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link href="/explore" className="hover:text-ink">
            Explore
          </Link>
          <span>/</span>
          <Link href={`/explore?category=${product.category}`} className="hover:text-ink">
            {product.categoryName || product.category}
          </Link>
          <span>/</span>
          <span className="truncate font-medium text-ink">{product.name}</span>
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Gallery & Full Description */}
          <div className="space-y-8 lg:col-span-7">
            <div>
              <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                  <img
                    src={activeImage || product.thumbnail}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              {allImages.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                  {allImages.map((img) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`aspect-[16/10] w-28 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                        activeImage === img ? "border-accent" : "border-line opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img src={img} alt="Preview" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Description */}
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="font-heading text-xl font-bold text-ink">Overview</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{product.shortDescription}</p>
              <div className="mt-4 whitespace-pre-line text-sm leading-7 text-ink">
                {product.fullDescription}
              </div>

              {product.tags?.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
                  {product.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/explore?q=${encodeURIComponent(tag)}`}
                      className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-ink-muted hover:border-accent hover:text-accent"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Version Changelog (Optional 5) */}
            {product.updateHistory && product.updateHistory.length > 0 && (
              <div className="rounded-2xl border border-line bg-surface p-6">
                <h3 className="font-heading text-base font-bold text-ink">Release History</h3>
                <div className="mt-4 space-y-3">
                  {[...product.updateHistory].reverse().map((u, i) => (
                    <div
                      key={`${u.version}-${i}`}
                      className="flex items-start justify-between gap-4 rounded-xl bg-canvas p-3.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-accent">v{u.version}</span>
                        <p className="mt-1 text-ink-muted">{u.notes}</p>
                      </div>
                      <span className="shrink-0 text-ink-subtle">{formatDate(u.updatedAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Verified Reviews */}
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8" id="reviews">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
                <div>
                  <h2 className="font-heading text-xl font-bold text-ink">
                    Verified Customer Reviews
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    Only buyers with completed Stripe purchases can post reviews.
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-canvas px-3.5 py-2">
                  <Star size={16} className="fill-amber-400 text-amber-400" />
                  <span className="font-mono text-base font-bold text-ink">
                    {product.averageRating > 0 ? product.averageRating.toFixed(1) : "—"}
                  </span>
                  <span className="text-xs text-ink-muted">({reviews.length})</span>
                </div>
              </div>

              {/* Write / Edit Review Form */}
              {(canCreateReview || editingReviewId) && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="mt-6 space-y-4 rounded-xl border border-blue-100 bg-accent-soft/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm font-bold text-ink">
                      {editingReviewId ? "Edit your review" : "Write a verified review"}
                    </h3>
                    {editingReviewId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingReviewId(null);
                          setComment("");
                          setRating(5);
                        }}
                        className="cursor-pointer text-xs font-semibold text-ink-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="cursor-pointer p-0.5"
                      >
                        <Star
                          size={22}
                          className={
                            star <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "fill-transparent text-zinc-300"
                          }
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-ink">{rating}/5</span>
                  </div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how this digital asset helped your project..."
                    className="w-full rounded-xl border border-line-strong bg-surface p-3 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-ink px-4 text-xs font-semibold text-white hover:bg-accent disabled:opacity-60"
                  >
                    {submittingReview
                      ? "Saving..."
                      : editingReviewId
                      ? "Update Review"
                      : "Submit Review"}
                  </button>
                </form>
              )}

              {/* Reviews list */}
              <div className="mt-6 space-y-4">
                {reviews.length === 0 ? (
                  <p className="py-6 text-center text-sm text-ink-muted">
                    No customer reviews yet. Be the first verified purchaser to share feedback.
                  </p>
                ) : (
                  reviews.map((rev) => {
                    const isMine = Boolean(user && user.id === rev.buyerId);
                    return (
                      <div key={rev.id} className="rounded-xl border border-line bg-canvas p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                rev.buyerImage ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(rev.buyerName)}&background=0F172A&color=fff`
                              }
                              alt={rev.buyerName}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                            <div>
                              <p className="text-sm font-bold text-ink">{rev.buyerName}</p>
                              <div className="flex items-center gap-2">
                                <Stars rating={rev.rating} size={13} />
                                <span className="text-[11px] text-ink-subtle">
                                  {formatDate(rev.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Badge tone="success">Verified</Badge>
                            {isMine && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingReviewId(rev.id);
                                    setRating(rev.rating);
                                    setComment(rev.comment);
                                  }}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-accent"
                                  title="Edit review"
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReview(rev.id)}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-danger"
                                  title="Delete review"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-ink">{rev.comment}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right: Sticky Purchase Card */}
          <div className="lg:col-span-5">
            <div className="sticky top-22 space-y-5">
              <div className="rounded-2xl border border-line bg-surface p-6 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.12)] sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="accent">{product.categoryName || product.category}</Badge>
                  {product.version && (
                    <span className="font-mono text-xs text-ink-subtle">v{product.version}</span>
                  )}
                </div>

                <h1 className="font-heading mt-3 text-2xl font-bold leading-snug text-ink sm:text-[26px]">
                  {product.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <Stars rating={product.averageRating} size={14} />
                    {product.averageRating > 0 ? product.averageRating.toFixed(1) : "New"}
                    <span className="font-normal text-ink-muted">
                      ({product.reviewCount} reviews)
                    </span>
                  </span>
                  <span>·</span>
                  <span>{product.totalSales} sales</span>
                </div>

                {/* Price */}
                <div className="mt-5 flex items-baseline gap-3">
                  <span className="font-mono text-3xl font-bold text-ink">
                    {formatCurrency(effective)}
                  </span>
                  {discountPct > 0 && (
                    <>
                      <span className="font-mono text-base text-ink-subtle line-through">
                        {formatCurrency(product.price)}
                      </span>
                      <Badge tone="success">Save {discountPct}%</Badge>
                    </>
                  )}
                </div>

                {/* Order Summary Preview */}
                <div className="mt-5 space-y-2 rounded-xl border border-line bg-canvas p-4 text-xs">
                  <div className="flex justify-between text-ink-muted">
                    <span>Subtotal</span>
                    <span className="font-mono text-ink">{formatCurrency(product.price)}</span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>Applicable Discount</span>
                    <span className="font-mono text-success">
                      -{formatCurrency(discountAmt)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-line pt-2 font-semibold text-ink">
                    <span>Final Amount</span>
                    <span className="font-mono text-sm">{formatCurrency(effective)}</span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="mt-5 space-y-2.5">
                  {product.hasPurchased ? (
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-success text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                    >
                      <Download size={16} />
                      Download Licensed Asset
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleBuyNow}
                        className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-white transition-colors hover:bg-accent"
                      >
                        <Zap size={16} />
                        Buy Now — {formatCurrency(effective)}
                      </button>
                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
                      >
                        <ShoppingBag size={16} />
                        {hasItem(pid) ? "In Cart — Go Add More" : "Add to Cart"}
                      </button>
                    </>
                  )}

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleWishlist(pid)}
                      className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                        isWishlisted(pid)
                          ? "border-red-200 bg-danger-soft text-danger"
                          : "border-line bg-surface text-ink-muted hover:text-ink"
                      }`}
                    >
                      <Heart size={14} className={isWishlisted(pid) ? "fill-current" : ""} />
                      {isWishlisted(pid) ? "Saved" : "Wishlist"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(product)}
                      className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                        isComparing(pid)
                          ? "border-blue-200 bg-accent-soft text-accent"
                          : "border-line bg-surface text-ink-muted hover:text-ink"
                      }`}
                    >
                      <GitCompare size={14} />
                      {isComparing(pid) ? "Comparing" : "Compare"}
                    </button>
                  </div>
                </div>

                {/* Specs list */}
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-5 text-xs">
                  <div className="flex items-center gap-2 text-ink-muted">
                    <FileArchive size={15} className="shrink-0 text-accent" />
                    <span>
                      Format: <strong className="font-mono text-ink">{product.fileType}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-ink-muted">
                    <HardDrive size={15} className="shrink-0 text-accent" />
                    <span>
                      Size: <strong className="font-mono text-ink">{product.fileSize}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-ink-muted">
                    <Monitor size={15} className="shrink-0 text-accent" />
                    <span className="truncate">
                      {product.software || "Cross-platform"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-ink-muted">
                    <Calendar size={15} className="shrink-0 text-accent" />
                    <span>Updated {formatDate(product.updatedAt || product.createdAt)}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success">
                  <ShieldCheck size={16} className="shrink-0" />
                  <span>Stripe-verified purchase · Commercial license included</span>
                </div>
              </div>

              {/* Seller Card */}
              <div className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Created By
                </p>
                <Link
                  href={`/sellers/${product.seller?.id || product.sellerId}`}
                  className="group mt-3 flex items-center gap-3.5"
                >
                  <img
                    src={
                      product.seller?.image ||
                      product.sellerImage ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(product.sellerName)}&background=0F172A&color=fff`
                    }
                    alt={product.sellerName}
                    className="h-12 w-12 rounded-xl border border-line object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-heading truncate text-sm font-bold text-ink group-hover:text-accent">
                        {product.seller?.name || product.sellerName}
                      </h3>
                      {(product.seller?.sellerVerified || product.sellerVerified) && (
                        <BadgeCheck size={15} className="shrink-0 text-accent" />
                      )}
                    </div>
                    <p className="truncate text-xs text-ink-muted">
                      View creator store & all assets →
                    </p>
                  </div>
                </Link>
                {product.hasPurchased && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-success">
                    <CheckCircle2 size={14} /> You own a verified license for this product
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
