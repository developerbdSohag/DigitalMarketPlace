import { Router } from "express";
import { z } from "zod";
import { collections } from "../../config/db.js";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.js";
import { AppError, asyncHandler } from "../../utils/errors.js";
import { slugify, toObjectId } from "../../utils/helpers.js";
import type { CouponItem } from "../../types/index.js";

const router = Router();

const COUPONS_DOC_SLUG = "__system_coupons__";

const categorySchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().min(4).max(300).optional().default(""),
  icon: z.string().max(40).optional().default("Layers"),
  isActive: z.boolean().optional().default(true),
});

const couponSchema = z.object({
  code: z
    .string()
    .min(3)
    .max(24)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, "")),
  type: z.enum(["percentage", "fixed"]),
  value: z.number().positive(),
  minSpend: z.number().min(0).optional().default(0),
  maxDiscount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional().default(100),
  expiresAt: z.string().min(4),
  description: z.string().max(160).optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export async function getCouponsList(): Promise<CouponItem[]> {
  const doc = await collections.categories().findOne({ slug: COUPONS_DOC_SLUG });
  return Array.isArray(doc?.coupons) ? doc!.coupons : [];
}

export async function ensureCouponsDoc() {
  const cats = collections.categories();
  const existing = await cats.findOne({ slug: COUPONS_DOC_SLUG });
  if (!existing) {
    const now = new Date();
    await cats.insertOne({
      name: "System Coupons Config",
      slug: COUPONS_DOC_SLUG,
      description: "Internal embedded coupon definitions",
      isActive: false,
      isSystem: true,
      coupons: [],
      createdAt: now,
      updatedAt: now,
    });
  }
}

export function calculateCouponDiscount(
  coupon: CouponItem,
  subtotal: number,
  userId: string
): { valid: boolean; discount: number; message?: string } {
  if (!coupon.isActive) {
    return { valid: false, discount: 0, message: "This coupon is no longer active." };
  }
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discount: 0, message: "This coupon has expired." };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, message: "This coupon has reached its usage limit." };
  }
  if (Array.isArray(coupon.usedBy) && coupon.usedBy.includes(userId)) {
    return { valid: false, discount: 0, message: "You have already used this coupon." };
  }
  if (subtotal < coupon.minSpend) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of $${coupon.minSpend.toFixed(2)} required for this coupon.`,
    };
  }

  let discount =
    coupon.type === "percentage" ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  if (discount > subtotal) {
    discount = subtotal;
  }
  discount = Math.round(discount * 100) / 100;
  return { valid: true, discount };
}

// Public: list active categories with product counts via aggregation
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const data = await collections
      .categories()
      .aggregate([
        { $match: { isActive: true, isSystem: { $ne: true } } },
        {
          $lookup: {
            from: "products",
            let: { catSlug: "$slug" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$category", "$$catSlug"] },
                      { $eq: ["$status", "approved"] },
                    ],
                  },
                },
              },
              { $count: "count" },
            ],
            as: "productStats",
          },
        },
        {
          $addFields: {
            productCount: {
              $ifNull: [{ $arrayElemAt: ["$productStats.count", 0] }, 0],
            },
          },
        },
        { $project: { productStats: 0, coupons: 0 } },
        { $sort: { name: 1 } },
      ])
      .toArray();

    res.json({
      success: true,
      data: data.map((c) => ({ ...c, id: c._id.toString() })),
    });
  })
);

// Public/Authenticated: validate coupon code for checkout preview
router.post(
  "/coupons/validate",
  verifyToken,
  asyncHandler(async (req, res) => {
    const { code, subtotal } = z
      .object({
        code: z.string().min(2).max(24),
        subtotal: z.number().positive(),
      })
      .parse(req.body);

    const normalized = code.trim().toUpperCase();
    const coupons = await getCouponsList();
    const coupon = coupons.find((c) => c.code === normalized);
    if (!coupon) {
      throw new AppError("Invalid coupon code.", 404, "INVALID_COUPON");
    }

    const result = calculateCouponDiscount(coupon, subtotal, req.user!.id);
    if (!result.valid) {
      throw new AppError(result.message || "Coupon is not applicable.", 400, "COUPON_INVALID");
    }

    res.json({
      success: true,
      data: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        discount: result.discount,
        finalAmount: Math.max(0, Math.round((subtotal - result.discount) * 100) / 100),
        description: coupon.description,
      },
    });
  })
);

// Admin: list all coupons
router.get(
  "/coupons/all",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (_req, res) => {
    await ensureCouponsDoc();
    const coupons = await getCouponsList();
    res.json({ success: true, data: coupons });
  })
);

// Admin: create coupon
router.post(
  "/coupons",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const parsed = couponSchema.parse(req.body);
    if (parsed.type === "percentage" && parsed.value > 95) {
      throw new AppError("Percentage discount cannot exceed 95%.", 400);
    }
    const expiresAt = new Date(parsed.expiresAt);
    if (Number.isNaN(expiresAt.getTime())) {
      throw new AppError("Invalid expiration date.", 400);
    }

    await ensureCouponsDoc();
    const coupons = await getCouponsList();
    if (coupons.some((c) => c.code === parsed.code)) {
      throw new AppError("A coupon with this code already exists.", 409);
    }

    const newCoupon: CouponItem = {
      code: parsed.code,
      type: parsed.type,
      value: parsed.value,
      minSpend: parsed.minSpend,
      maxDiscount: parsed.maxDiscount,
      usageLimit: parsed.usageLimit,
      usedCount: 0,
      usedBy: [],
      expiresAt,
      isActive: parsed.isActive,
      description: parsed.description,
      createdAt: new Date(),
    };

    await collections.categories().updateOne(
      { slug: COUPONS_DOC_SLUG },
      { $push: { coupons: newCoupon }, $set: { updatedAt: new Date() } }
    );

    res.status(201).json({ success: true, data: newCoupon, message: "Coupon created successfully." });
  })
);

// Admin: toggle coupon active status
router.patch(
  "/coupons/:code",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const code = req.params.code.toUpperCase();
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
    const result = await collections.categories().updateOne(
      { slug: COUPONS_DOC_SLUG, "coupons.code": code },
      { $set: { "coupons.$.isActive": isActive, updatedAt: new Date() } }
    );
    if (result.matchedCount === 0) {
      throw new AppError("Coupon not found.", 404);
    }
    res.json({ success: true, message: `Coupon ${isActive ? "activated" : "deactivated"}.` });
  })
);

// Admin: delete coupon
router.delete(
  "/coupons/:code",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const code = req.params.code.toUpperCase();
    await collections.categories().updateOne(
      { slug: COUPONS_DOC_SLUG },
      { $pull: { coupons: { code } }, $set: { updatedAt: new Date() } }
    );
    res.json({ success: true, message: "Coupon deleted." });
  })
);

// Admin: create category
router.post(
  "/",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const parsed = categorySchema.parse(req.body);
    const slug = slugify(parsed.name);
    const now = new Date();
    const doc = {
      name: parsed.name,
      slug,
      description: parsed.description,
      icon: parsed.icon,
      isActive: parsed.isActive,
      isSystem: false,
      createdAt: now,
      updatedAt: now,
    };
    const result = await collections.categories().insertOne(doc);
    res.status(201).json({
      success: true,
      data: { ...doc, id: result.insertedId.toString(), _id: result.insertedId },
    });
  })
);

// Admin: update category
router.patch(
  "/:id",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid category ID.", 400);
    const parsed = categorySchema.partial().parse(req.body);
    const update: any = { ...parsed, updatedAt: new Date() };
    if (parsed.name) update.slug = slugify(parsed.name);
    const result = await collections.categories().updateOne(
      { _id: oid, isSystem: { $ne: true } },
      { $set: update }
    );
    if (result.matchedCount === 0) throw new AppError("Category not found.", 404);
    res.json({ success: true, message: "Category updated." });
  })
);

export default router;
