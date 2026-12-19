import { Router } from "express";
import { z } from "zod";
import { collections } from "../../config/db.js";
import {
  verifyToken,
  verifyAdmin,
  verifySellerOnly,
  optionalAuth,
} from "../../middlewares/auth.js";
import { AppError, asyncHandler } from "../../utils/errors.js";
import { slugify, toObjectId, generateStorageKey } from "../../utils/helpers.js";

const router = Router();

const ALLOWED_FILE_TYPES = [
  "ZIP",
  "FIG",
  "PDF",
  "PSD",
  "SKETCH",
  "AI",
  "EPS",
  "PPTX",
  "KEY",
  "XD",
  "BLEND",
  "SVG",
  "OTF",
  "TTF",
  "HTML",
  "TSX",
  "JS",
];

const createProductSchema = z.object({
  name: z.string().min(3).max(120),
  category: z.string().min(2).max(60),
  shortDescription: z.string().min(10).max(240),
  fullDescription: z.string().min(20).max(5000),
  thumbnail: z.string().url("Valid thumbnail URL is required."),
  previewImages: z.array(z.string().url()).max(6).optional().default([]),
  price: z.number().positive().max(10000),
  discountPrice: z.number().positive().max(10000).nullable().optional(),
  tags: z.array(z.string().min(1).max(32)).max(12).optional().default([]),
  fileType: z.string().min(2).max(20),
  fileSize: z.string().min(1).max(30),
  storageKey: z.string().min(4).max(240).optional(),
  fileMeta: z
    .object({
      fileName: z.string().min(1).max(160),
      mimeType: z.string().min(1).max(120),
      sizeBytes: z.number().int().positive().max(50 * 1024 * 1024),
      contentBase64: z.string().optional(),
    })
    .optional(),
  demoUrl: z.string().url().optional().or(z.literal("")),
  software: z.string().max(80).optional().default(""),
  version: z.string().max(24).optional().default("1.0.0"),
});

const updateProductSchema = createProductSchema.partial().extend({
  updateNote: z.string().max(500).optional(),
  archive: z.boolean().optional(),
});

function formatPublicProduct(p: any) {
  if (!p) return null;
  const { storageKey, fileMeta, ...safe } = p;
  return {
    ...safe,
    id: p._id?.toString() || p.id,
    _id: p._id?.toString() || p.id,
    hasPrivateFile: Boolean(storageKey || fileMeta),
    effectivePrice:
      typeof p.discountPrice === "number" && p.discountPrice > 0 && p.discountPrice < p.price
        ? p.discountPrice
        : p.price,
  };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Public: Featured products (strictly 6 approved products via MongoDB limit)
router.get(
  "/featured",
  asyncHandler(async (_req, res) => {
    const products = await collections
      .products()
      .find(
        { status: "approved" },
        { projection: { storageKey: 0, "fileMeta.contentBase64": 0 } }
      )
      .sort({ averageRating: -1, totalSales: -1, createdAt: -1 })
      .limit(6)
      .toArray();

    res.json({ success: true, data: products.map(formatPublicProduct) });
  })
);

// Public: Trending products (by totalSales)
router.get(
  "/trending",
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 12);
    const products = await collections
      .products()
      .find(
        { status: "approved" },
        { projection: { storageKey: 0, "fileMeta.contentBase64": 0 } }
      )
      .sort({ totalSales: -1, averageRating: -1 })
      .limit(limit)
      .toArray();

    res.json({ success: true, data: products.map(formatPublicProduct) });
  })
);

// Public: Recently Added approved products
router.get(
  "/recent",
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 4, 1), 12);
    const products = await collections
      .products()
      .find(
        { status: "approved" },
        { projection: { storageKey: 0, "fileMeta.contentBase64": 0 } }
      )
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    res.json({ success: true, data: products.map(formatPublicProduct) });
  })
);

// Public: Distinct available file types for Explore filter dropdown
router.get(
  "/file-types",
  asyncHandler(async (_req, res) => {
    const types = await collections.products().distinct("fileType", { status: "approved" });
    res.json({
      success: true,
      data: types.filter(Boolean).sort(),
    });
  })
);

// Public: Batch fetch up to 3 products for Product Comparison (Optional 2)
router.get(
  "/compare",
  asyncHandler(async (req, res) => {
    const idsRaw = String(req.query.ids || "").trim();
    if (!idsRaw) return res.json({ success: true, data: [] });
    const ids = idsRaw
      .split(",")
      .map((s) => s.trim())
      .slice(0, 3)
      .map(toObjectId)
      .filter(Boolean) as any[];

    if (ids.length === 0) return res.json({ success: true, data: [] });

    const products = await collections
      .products()
      .find(
        { _id: { $in: ids }, status: "approved" },
        { projection: { storageKey: 0, "fileMeta.contentBase64": 0 } }
      )
      .toArray();

    res.json({ success: true, data: products.map(formatPublicProduct) });
  })
);

// Public: Explore Products (search + filter + sort + pagination on backend)
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const {
      q = "",
      category = "",
      minPrice,
      maxPrice,
      rating,
      fileType = "",
      sort = "newest",
      page = "1",
      limit = "9",
      sellerId = "",
    } = req.query as Record<string, string>;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 9, 1), 36);
    const skip = (pageNum - 1) * pageSize;

    const match: Record<string, any> = { status: "approved" };

    if (category && category !== "all") {
      match.category = category.trim().toLowerCase();
    }

    if (fileType && fileType !== "all") {
      match.fileType = { $regex: `^${escapeRegex(fileType.trim())}$`, $options: "i" };
    }

    if (sellerId) {
      match.sellerId = sellerId.trim();
    }

    const minP = minPrice !== undefined && minPrice !== "" ? Number(minPrice) : null;
    const maxP = maxPrice !== undefined && maxPrice !== "" ? Number(maxPrice) : null;

    if (minP !== null && !Number.isNaN(minP) && minP >= 0) {
      match.$expr = {
        $and: [
          ...(match.$expr?.$and || []),
          { $gte: [{ $ifNull: ["$discountPrice", "$price"] }, minP] },
        ],
      };
    }

    if (maxP !== null && !Number.isNaN(maxP) && maxP >= 0) {
      match.$expr = {
        $and: [
          ...(match.$expr?.$and || []),
          { $lte: [{ $ifNull: ["$discountPrice", "$price"] }, maxP] },
        ],
      };
    }

    const minRating = rating !== undefined && rating !== "" ? Number(rating) : null;
    if (minRating !== null && !Number.isNaN(minRating) && minRating > 0) {
      match.averageRating = { $gte: minRating };
    }

    const search = q.trim();
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      match.$or = [
        { name: rx },
        { shortDescription: rx },
        { fullDescription: rx },
        { tags: rx },
        { sellerName: rx },
        { software: rx },
        { categoryName: rx },
        { fileType: rx },
      ];
    }

    let sortStage: Record<string, any> = { createdAt: -1 };
    if (sort === "price_asc") {
      sortStage = { effectivePrice: 1, createdAt: -1 };
    } else if (sort === "price_desc") {
      sortStage = { effectivePrice: -1, createdAt: -1 };
    } else if (sort === "popular" || sort === "best_selling") {
      sortStage = { totalSales: -1, averageRating: -1 };
    } else if (sort === "rating") {
      sortStage = { averageRating: -1, reviewCount: -1 };
    } else {
      sortStage = { createdAt: -1 };
    }

    const pipeline: any[] = [
      { $match: match },
      {
        $addFields: {
          effectivePrice: {
            $cond: [
              {
                $and: [
                  { $gt: ["$discountPrice", 0] },
                  { $lt: ["$discountPrice", "$price"] },
                ],
              },
              "$discountPrice",
              "$price",
            ],
          },
        },
      },
      {
        $facet: {
          items: [
            { $sort: sortStage },
            { $skip: skip },
            { $limit: pageSize },
            { $project: { storageKey: 0, "fileMeta.contentBase64": 0 } },
          ],
          totalCount: [{ $count: "count" }],
        },
      },
    ];

    const [result] = await collections.products().aggregate(pipeline).toArray();
    const total = result?.totalCount?.[0]?.count || 0;
    const totalPages = Math.max(Math.ceil(total / pageSize), 1);

    res.json({
      success: true,
      data: (result?.items || []).map(formatPublicProduct),
      pagination: {
        total,
        page: pageNum,
        pageSize,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
    });
  })
);

// Seller: list own products
router.get(
  "/seller/my-products",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const pageNum = Math.max(parseInt(String(req.query.page || "1"), 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(String(req.query.limit || "10"), 10) || 10, 1), 50);
    const status = String(req.query.status || "all");
    const match: Record<string, any> = { sellerId: req.user!.id };
    if (status && status !== "all") match.status = status;

    const [items, total] = await Promise.all([
      collections
        .products()
        .find(match, { projection: { "fileMeta.contentBase64": 0 } })
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * pageSize)
        .limit(pageSize)
        .toArray(),
      collections.products().countDocuments(match),
    ]);

    res.json({
      success: true,
      data: items.map((p) => ({
        ...p,
        id: p._id.toString(),
        _id: p._id.toString(),
      })),
      pagination: {
        total,
        page: pageNum,
        pageSize,
        totalPages: Math.max(Math.ceil(total / pageSize), 1),
      },
    });
  })
);

// Admin: list all products with filter & search & pagination
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const pageNum = Math.max(parseInt(String(req.query.page || "1"), 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(String(req.query.limit || "12"), 10) || 12, 1), 50);
    const status = String(req.query.status || "all");
    const search = String(req.query.q || "").trim();

    const match: Record<string, any> = {};
    if (status && status !== "all") match.status = status;
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      match.$or = [{ name: rx }, { sellerName: rx }, { categoryName: rx }];
    }

    const [items, total] = await Promise.all([
      collections
        .products()
        .find(match, { projection: { "fileMeta.contentBase64": 0 } })
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * pageSize)
        .limit(pageSize)
        .toArray(),
      collections.products().countDocuments(match),
    ]);

    res.json({
      success: true,
      data: items.map((p) => ({
        ...p,
        id: p._id.toString(),
        _id: p._id.toString(),
      })),
      pagination: {
        total,
        page: pageNum,
        pageSize,
        totalPages: Math.max(Math.ceil(total / pageSize), 1),
      },
    });
  })
);

// Seller: Create new product (always Pending status)
router.post(
  "/",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const parsed = createProductSchema.parse(req.body);

    const upperType = parsed.fileType.trim().toUpperCase();
    if (!ALLOWED_FILE_TYPES.includes(upperType)) {
      throw new AppError(
        `Unsupported file type "${upperType}". Permitted types: ${ALLOWED_FILE_TYPES.join(", ")}`,
        400
      );
    }

    if (
      parsed.discountPrice !== null &&
      parsed.discountPrice !== undefined &&
      parsed.discountPrice >= parsed.price
    ) {
      throw new AppError("Discount price must be lower than the regular price.", 400);
    }

    const categoryDoc = await collections
      .categories()
      .findOne({ slug: parsed.category.toLowerCase(), isActive: true, isSystem: { $ne: true } });
    if (!categoryDoc) {
      throw new AppError("Selected category does not exist or is inactive.", 400);
    }

    const baseSlug = slugify(parsed.name);
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;
    const storageKey = parsed.storageKey || generateStorageKey(parsed.fileMeta?.fileName || `${baseSlug}.${upperType.toLowerCase()}`);

    const sellerDoc = await collections.users().findOne({
      $or: [{ _id: toObjectId(req.user!.id) as any }, { id: req.user!.id as any }].filter(Boolean),
    });

    const now = new Date();
    const productDoc = {
      name: parsed.name.trim(),
      slug: uniqueSlug,
      category: categoryDoc.slug,
      categoryName: categoryDoc.name,
      shortDescription: parsed.shortDescription.trim(),
      fullDescription: parsed.fullDescription.trim(),
      thumbnail: parsed.thumbnail,
      previewImages: parsed.previewImages.length > 0 ? parsed.previewImages : [parsed.thumbnail],
      price: Math.round(parsed.price * 100) / 100,
      discountPrice:
        parsed.discountPrice && parsed.discountPrice > 0
          ? Math.round(parsed.discountPrice * 100) / 100
          : null,
      tags: Array.from(new Set(parsed.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))),
      fileType: upperType,
      fileSize: parsed.fileSize.trim(),
      storageKey,
      fileMeta: parsed.fileMeta,
      sellerId: req.user!.id,
      sellerName: sellerDoc?.storeName || req.user!.name,
      sellerImage: req.user!.image || "",
      sellerVerified: Boolean(req.user!.sellerVerified),
      status: "pending" as const,
      totalSales: 0,
      averageRating: 0,
      reviewCount: 0,
      version: parsed.version || "1.0.0",
      updateHistory: [
        {
          version: parsed.version || "1.0.0",
          notes: "Initial release submitted for review.",
          updatedAt: now,
        },
      ],
      demoUrl: parsed.demoUrl || "",
      software: parsed.software || "",
      createdAt: now,
      updatedAt: now,
    };

    const result = await collections.products().insertOne(productDoc);
    res.status(201).json({
      success: true,
      message: "Product submitted successfully and is awaiting Admin approval.",
      data: formatPublicProduct({ ...productDoc, _id: result.insertedId }),
    });
  })
);

// Seller: Update own product
router.patch(
  "/:id",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid product ID.", 400);

    const existing = await collections.products().findOne({ _id: oid });
    if (!existing) throw new AppError("Product not found.", 404);
    if (existing.sellerId !== req.user!.id) {
      throw new AppError("You can only modify your own products.", 403);
    }

    const parsed = updateProductSchema.parse(req.body);
    const update: Record<string, any> = { updatedAt: new Date() };

    if (parsed.archive === true) {
      update.status = "archived";
    } else {
      const importantFieldsChanged =
        (parsed.name && parsed.name !== existing.name) ||
        (parsed.price !== undefined && parsed.price !== existing.price) ||
        (parsed.fullDescription && parsed.fullDescription !== existing.fullDescription) ||
        (parsed.category && parsed.category !== existing.category) ||
        Boolean(parsed.fileMeta);

      if (parsed.name !== undefined) update.name = parsed.name.trim();
      if (parsed.shortDescription !== undefined)
        update.shortDescription = parsed.shortDescription.trim();
      if (parsed.fullDescription !== undefined)
        update.fullDescription = parsed.fullDescription.trim();
      if (parsed.thumbnail !== undefined) update.thumbnail = parsed.thumbnail;
      if (parsed.previewImages !== undefined) update.previewImages = parsed.previewImages;
      if (parsed.price !== undefined) update.price = Math.round(parsed.price * 100) / 100;
      if (parsed.discountPrice !== undefined) {
        const refPrice = update.price ?? existing.price;
        if (parsed.discountPrice !== null && parsed.discountPrice >= refPrice) {
          throw new AppError("Discount price must be lower than regular price.", 400);
        }
        update.discountPrice =
          parsed.discountPrice && parsed.discountPrice > 0
            ? Math.round(parsed.discountPrice * 100) / 100
            : null;
      }
      if (parsed.tags !== undefined) {
        update.tags = Array.from(new Set(parsed.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)));
      }
      if (parsed.fileType !== undefined) update.fileType = parsed.fileType.trim().toUpperCase();
      if (parsed.fileSize !== undefined) update.fileSize = parsed.fileSize.trim();
      if (parsed.demoUrl !== undefined) update.demoUrl = parsed.demoUrl;
      if (parsed.software !== undefined) update.software = parsed.software;
      if (parsed.category !== undefined) {
        const cat = await collections
          .categories()
          .findOne({ slug: parsed.category.toLowerCase(), isActive: true, isSystem: { $ne: true } });
        if (!cat) throw new AppError("Invalid category.", 400);
        update.category = cat.slug;
        update.categoryName = cat.name;
      }
      if (parsed.fileMeta) {
        update.fileMeta = parsed.fileMeta;
        update.storageKey = generateStorageKey(parsed.fileMeta.fileName);
      }

      // Optional 5: record update notification for buyers when pushing version note
      if (parsed.updateNote && parsed.updateNote.trim()) {
        const nextVersion = parsed.version?.trim() || `${existing.version || "1.0.0"}-rev`;
        update.version = nextVersion;
        await collections.products().updateOne(
          { _id: oid },
          {
            $push: {
              updateHistory: {
                version: nextVersion,
                notes: parsed.updateNote.trim(),
                updatedAt: new Date(),
              },
            },
          }
        );
      } else if (parsed.version) {
        update.version = parsed.version.trim();
      }

      // Security: sellers cannot approve their own products; major changes return to pending
      if (importantFieldsChanged && !parsed.updateNote) {
        update.status = "pending";
        update.rejectionReason = "";
      } else if (existing.status === "rejected") {
        update.status = "pending";
        update.rejectionReason = "";
      }
    }

    await collections.products().updateOne({ _id: oid }, { $set: update });
    const updated = await collections.products().findOne({ _id: oid });

    res.json({
      success: true,
      message:
        update.status === "pending"
          ? "Product updated and re-submitted for Admin approval."
          : "Product updated successfully.",
      data: formatPublicProduct(updated),
    });
  })
);

// Seller: Delete or Archive own product
router.delete(
  "/:id",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid product ID.", 400);

    const existing = await collections.products().findOne({ _id: oid });
    if (!existing) throw new AppError("Product not found.", 404);
    if (existing.sellerId !== req.user!.id) {
      throw new AppError("You can only delete your own products.", 403);
    }

    // If product already has sales, archive instead of hard-delete to preserve buyer purchase history
    if (existing.totalSales > 0) {
      await collections
        .products()
        .updateOne({ _id: oid }, { $set: { status: "archived", updatedAt: new Date() } });
      return res.json({
        success: true,
        message: "Product archived because it has existing customer orders.",
      });
    }

    await collections.products().deleteOne({ _id: oid });
    res.json({ success: true, message: "Product deleted successfully." });
  })
);

// Admin: Approve / Reject / Archive product
router.patch(
  "/admin/:id/status",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid product ID.", 400);

    const { status, rejectionReason } = z
      .object({
        status: z.enum(["approved", "rejected", "archived", "pending"]),
        rejectionReason: z.string().max(500).optional(),
      })
      .parse(req.body);

    if (status === "rejected" && (!rejectionReason || rejectionReason.trim().length < 5)) {
      throw new AppError("A clear rejection reason (at least 5 characters) is required.", 400);
    }

    const result = await collections.products().updateOne(
      { _id: oid },
      {
        $set: {
          status,
          rejectionReason: status === "rejected" ? rejectionReason!.trim() : "",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) throw new AppError("Product not found.", 404);

    res.json({
      success: true,
      message: `Product status updated to ${status}.`,
    });
  })
);

// Admin: Delete product
router.delete(
  "/admin/:id",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.id);
    if (!oid) throw new AppError("Invalid product ID.", 400);
    const result = await collections.products().deleteOne({ _id: oid });
    if (result.deletedCount === 0) throw new AppError("Product not found.", 404);
    res.json({ success: true, message: "Product permanently removed." });
  })
);

// Public (or owner/admin): Single product details by ObjectId or slug
router.get(
  "/:id",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const idOrSlug = req.params.id;
    const oid = toObjectId(idOrSlug);
    const product = await collections
      .products()
      .findOne(oid ? { _id: oid } : { slug: idOrSlug }, {
        projection: { "fileMeta.contentBase64": 0 },
      });

    if (!product) throw new AppError("Product not found.", 404);

    const isOwner = req.user && req.user.id === product.sellerId;
    const isAdmin = req.user && req.user.role === "admin";

    if (product.status !== "approved" && !isOwner && !isAdmin) {
      throw new AppError("This product is not publicly available.", 404);
    }

    // Check if logged-in buyer already purchased this product
    let hasPurchased = false;
    if (req.user) {
      const paidOrder = await collections.orders().findOne({
        buyerId: req.user.id,
        paymentStatus: "paid",
        "items.productId": product._id.toString(),
      });
      hasPurchased = Boolean(paidOrder);
    }

    // Fetch seller info snippet
    const sellerOid = toObjectId(product.sellerId);
    const sellerDoc = await collections.users().findOne(
      sellerOid ? { _id: sellerOid } : ({ id: product.sellerId } as any),
      { projection: { name: 1, storeName: 1, image: 1, photoURL: 1, bio: 1, sellerVerified: 1, sellerVerification: 1, createdAt: 1 } }
    );

    const safeProduct = formatPublicProduct(product);

    res.json({
      success: true,
      data: {
        ...safeProduct,
        hasPurchased,
        seller: sellerDoc
          ? {
              id: sellerDoc._id?.toString() || product.sellerId,
              name: sellerDoc.storeName || sellerDoc.name || product.sellerName,
              image: sellerDoc.photoURL || sellerDoc.image || product.sellerImage || "",
              bio: sellerDoc.bio || "",
              sellerVerified: Boolean(
                sellerDoc.sellerVerified || sellerDoc.sellerVerification?.status === "verified"
              ),
              joinedAt: sellerDoc.createdAt,
            }
          : {
              id: product.sellerId,
              name: product.sellerName,
              image: product.sellerImage || "",
              sellerVerified: Boolean(product.sellerVerified),
            },
      },
    });
  })
);

export default router;
