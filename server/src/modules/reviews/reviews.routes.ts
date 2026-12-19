import { Router } from "express";
import { z } from "zod";
import { collections } from "../../config/db.js";
import {
  verifyToken,
  verifyAdmin,
  verifySellerOnly,
} from "../../middlewares/auth.js";
import { AppError, asyncHandler } from "../../utils/errors.js";
import { toObjectId } from "../../utils/helpers.js";

const router = Router();

const createReviewSchema = z.object({
  productId: z.string().min(4),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(8, "Review must be at least 8 characters.").max(1200),
});

const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(8, "Review must be at least 8 characters.").max(1200),
});

// Recalculate product averageRating & reviewCount using MongoDB Aggregation Pipeline
async function recalculateProductRating(productId: string) {
  const [stats] = await collections
    .reviews()
    .aggregate([
      { $match: { productId, status: "active" } },
      {
        $group: {
          _id: "$productId",
          avgRating: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const oid = toObjectId(productId);
  if (!oid) return;

  await collections.products().updateOne(
    { _id: oid },
    {
      $set: {
        averageRating: stats ? Math.round(stats.avgRating * 10) / 10 : 0,
        reviewCount: stats ? stats.count : 0,
        updatedAt: new Date(),
      },
    }
  );
}

// Public: Featured reviews for Home page (at least 4 genuine product reviews dynamically)
router.get(
  "/featured",
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 6, 4), 12);
    const reviews = await collections
      .reviews()
      .find({ status: "active" })
      .sort({ rating: -1, createdAt: -1 })
      .limit(limit)
      .toArray();

    res.json({
      success: true,
      data: reviews.map((r) => ({ ...r, id: r._id.toString(), _id: r._id.toString() })),
    });
  })
);

// Public: Reviews for a specific product
router.get(
  "/product/:productId",
  asyncHandler(async (req, res) => {
    const reviews = await collections
      .reviews()
      .find({ productId: req.params.productId, status: "active" })
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: reviews.map((r) => ({ ...r, id: r._id.toString(), _id: r._id.toString() })),
    });
  })
);

// Buyer: List own submitted reviews
router.get(
  "/my-reviews",
  verifyToken,
  asyncHandler(async (req, res) => {
    const reviews = await collections
      .reviews()
      .find({ buyerId: req.user!.id })
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: reviews.map((r) => ({ ...r, id: r._id.toString(), _id: r._id.toString() })),
    });
  })
);

// Seller: View reviews for own products (filterable by product & rating; read-only!)
router.get(
  "/seller/received",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const { productId = "", rating = "" } = req.query as Record<string, string>;
    const match: Record<string, any> = { sellerId: req.user!.id, status: "active" };
    if (productId && productId !== "all") match.productId = productId;
    if (rating && rating !== "all") {
      const rNum = parseInt(rating, 10);
      if (!Number.isNaN(rNum) && rNum >= 1 && rNum <= 5) match.rating = rNum;
    }

    const reviews = await collections
      .reviews()
      .find(match)
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: reviews.map((r) => ({ ...r, id: r._id.toString(), _id: r._id.toString() })),
    });
  })
);

// Admin: View all reviews (with optional search/filter)
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const status = String(req.query.status || "all");
    const match: Record<string, any> = {};
    if (status && status !== "all") match.status = status;

    const reviews = await collections
      .reviews()
      .find(match)
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: reviews.map((r) => ({ ...r, id: r._id.toString(), _id: r._id.toString() })),
    });
  })
);

// Eligible Buyer: Create review (one per purchased product, cannot review own product)
router.post(
  "/",
  verifyToken,
  asyncHandler(async (req, res) => {
    const parsed = createReviewSchema.parse(req.body);
    const oid = toObjectId(parsed.productId);
    if (!oid) throw new AppError("Invalid product ID.", 400);

    const product = await collections.products().findOne({ _id: oid });
    if (!product) throw new AppError("Product not found.", 404);

    if (product.sellerId === req.user!.id) {
      throw new AppError("Sellers cannot review their own products.", 403);
    }

    const paidOrder = await collections.orders().findOne({
      buyerId: req.user!.id,
      paymentStatus: "paid",
      "items.productId": parsed.productId,
    });

    if (!paidOrder) {
      throw new AppError(
        "Only verified buyers who have purchased this product can submit a review.",
        403,
        "PURCHASE_REQUIRED"
      );
    }

    const existing = await collections.reviews().findOne({
      productId: parsed.productId,
      buyerId: req.user!.id,
    });
    if (existing) {
      throw new AppError(
        "You have already reviewed this product. You can edit your existing review instead.",
        409
      );
    }

    const now = new Date();
    const doc = {
      productId: parsed.productId,
      productName: product.name,
      productThumbnail: product.thumbnail,
      buyerId: req.user!.id,
      buyerName: req.user!.name,
      buyerImage: req.user!.image || "",
      sellerId: product.sellerId,
      orderId: paidOrder.orderId,
      rating: parsed.rating,
      comment: parsed.comment.trim(),
      status: "active" as const,
      createdAt: now,
      updatedAt: now,
    };

    const result = await collections.reviews().insertOne(doc);
    await recalculateProductRating(parsed.productId);

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      data: { ...doc, id: result.insertedId.toString(), _id: result.insertedId.toString() },
    });
  })
);

// Buyer: Update own review
router.patch(
  "/:id",
  verifyToken,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid review ID.", 400);

    const existing = await collections.reviews().findOne({ _id: oid });
    if (!existing) throw new AppError("Review not found.", 404);
    if (existing.buyerId !== req.user!.id) {
      throw new AppError("You can only update your own reviews.", 403);
    }

    const parsed = updateReviewSchema.parse(req.body);
    await collections.reviews().updateOne(
      { _id: oid },
      {
        $set: {
          rating: parsed.rating,
          comment: parsed.comment.trim(),
          updatedAt: new Date(),
        },
      }
    );

    await recalculateProductRating(existing.productId);
    res.json({ success: true, message: "Review updated successfully." });
  })
);

// Buyer: Delete own review
router.delete(
  "/:id",
  verifyToken,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid review ID.", 400);

    const existing = await collections.reviews().findOne({ _id: oid });
    if (!existing) throw new AppError("Review not found.", 404);
    if (existing.buyerId !== req.user!.id) {
      throw new AppError("You can only delete your own reviews.", 403);
    }

    await collections.reviews().deleteOne({ _id: oid });
    await recalculateProductRating(existing.productId);
    res.json({ success: true, message: "Review deleted successfully." });
  })
);

// Admin: Remove violating review with required moderation reason
router.patch(
  "/admin/:id/remove",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid review ID.", 400);

    const { moderationReason } = z
      .object({
        moderationReason: z
          .string()
          .min(5, "A moderation reason (at least 5 characters) is required.")
          .max(400),
      })
      .parse(req.body);

    const existing = await collections.reviews().findOne({ _id: oid });
    if (!existing) throw new AppError("Review not found.", 404);

    await collections.reviews().updateOne(
      { _id: oid },
      {
        $set: {
          status: "removed",
          moderationReason: moderationReason.trim(),
          moderatedAt: new Date(),
          moderatedBy: req.user!.id,
          updatedAt: new Date(),
        },
      }
    );

    await recalculateProductRating(existing.productId);
    res.json({ success: true, message: "Review removed with moderation notice." });
  })
);

export default router;
