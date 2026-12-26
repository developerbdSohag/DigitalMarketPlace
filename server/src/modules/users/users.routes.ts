import { Router } from "express";
import { z } from "zod";
import { fromNodeHeaders } from "better-auth/node";
import { collections, getDb } from "../../config/db.js";
import { getAuth } from "../../config/auth.js";
import { verifyToken, verifyAdmin, verifySellerOnly } from "../../middlewares/auth.js";
import { AppError, asyncHandler } from "../../utils/errors.js";
import { sanitizeUser, toObjectId } from "../../utils/helpers.js";

const router = Router();

const safePhotoSchema = z
  .string()
  .max(600_000, "Profile image is too large (max ~400 KB after compression).")
  .refine(
    (val) =>
      val === "" ||
      /^https?:\/\//i.test(val) ||
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(val),
    "Please upload a valid image file (PNG, JPG, WebP, or GIF)."
  );

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  photoURL: safePhotoSchema.optional(),
  phone: z.string().max(30).optional(),
  bio: z.string().max(600).optional(),
  location: z.string().max(80).optional(),
  website: z.string().url().optional().or(z.literal("")),
  storeName: z.string().min(2).max(80).optional(),
  storeDescription: z.string().max(500).optional(),
});

const passwordStrengthSchema = z
  .string()
  .min(6, "Password must be at least 6 characters long.")
  .max(128, "Password is too long.")
  .refine((v) => /[A-Z]/.test(v), "Password must include at least one uppercase letter.")
  .refine((v) => /[a-z]/.test(v), "Password must include at least one lowercase letter.");

const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: passwordStrengthSchema,
});

const sellerApplicationSchema = z.object({
  storeName: z.string().min(3, "Store name must be at least 3 characters.").max(80),
  storeDescription: z
    .string()
    .min(20, "Please describe your store and creative work (min 20 characters).")
    .max(800),
  portfolioUrl: z.string().url("Please enter a valid portfolio URL.").optional().or(z.literal("")),
  specialty: z.string().max(80).optional().default(""),
  country: z.string().max(80).optional().default(""),
});

const verificationRequestSchema = z.object({
  businessName: z.string().min(2).max(100),
  portfolioUrl: z.string().url("Please provide a valid portfolio or website URL."),
  notes: z.string().min(10).max(500),
});

function buildUserQuery(id: string) {
  const oid = toObjectId(id);
  return oid ? { $or: [{ _id: oid }, { id: id as any }] } : ({ id } as any);
}

// Public: Featured Creators (Sellers with approved product count via aggregation)
router.get(
  "/creators/featured",
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 12);

    const creators = await collections
      .users()
      .aggregate([
        { $match: { role: "seller", status: { $ne: "blocked" } } },
        {
          $addFields: {
            uidStr: { $ifNull: ["$id", { $toString: "$_id" }] },
          },
        },
        {
          $lookup: {
            from: "products",
            let: { sid: "$uidStr", oidStr: { $toString: "$_id" } },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$status", "approved"] },
                      { $or: [{ $eq: ["$sellerId", "$$sid"] }, { $eq: ["$sellerId", "$$oidStr"] }] },
                    ],
                  },
                },
              },
              {
                $group: {
                  _id: null,
                  productCount: { $sum: 1 },
                  totalSales: { $sum: "$totalSales" },
                  avgRating: { $avg: { $cond: [{ $gt: ["$averageRating", 0] }, "$averageRating", null] } },
                },
              },
            ],
            as: "stats",
          },
        },
        {
          $addFields: {
            publishedProducts: { $ifNull: [{ $arrayElemAt: ["$stats.productCount", 0] }, 0] },
            totalSales: { $ifNull: [{ $arrayElemAt: ["$stats.totalSales", 0] }, 0] },
            averageRating: {
              $round: [{ $ifNull: [{ $arrayElemAt: ["$stats.avgRating", 0] }, 0] }, 1],
            },
          },
        },
        {
          $project: {
            id: "$uidStr",
            name: 1,
            storeName: 1,
            image: { $ifNull: ["$photoURL", "$image"] },
            bio: 1,
            location: 1,
            sellerVerified: {
              $or: [
                { $eq: ["$sellerVerified", true] },
                { $eq: ["$sellerVerification.status", "verified"] },
              ],
            },
            publishedProducts: 1,
            totalSales: 1,
            averageRating: 1,
            createdAt: 1,
          },
        },
        { $sort: { totalSales: -1, publishedProducts: -1 } },
        { $limit: limit },
      ])
      .toArray();

    res.json({
      success: true,
      data: creators.map((c) => ({ ...c, id: c.id || c._id?.toString() })),
    });
  })
);

// Public: Seller public profile + approved products
router.get(
  "/creators/:id",
  asyncHandler(async (req, res) => {
    const seller = await collections.users().findOne(buildUserQuery(req.params.id), {
      projection: {
        name: 1,
        storeName: 1,
        storeDescription: 1,
        image: 1,
        photoURL: 1,
        bio: 1,
        location: 1,
        website: 1,
        role: 1,
        status: 1,
        sellerVerified: 1,
        sellerVerification: 1,
        createdAt: 1,
      },
    });

    if (!seller || seller.status === "blocked") {
      throw new AppError("Creator profile not found.", 404);
    }

    const sellerIdCandidates = Array.from(
      new Set([seller._id?.toString(), (seller as any).id, req.params.id].filter(Boolean))
    );

    const products = await collections
      .products()
      .find(
        { sellerId: { $in: sellerIdCandidates }, status: "approved" },
        { projection: { storageKey: 0, "fileMeta.contentBase64": 0 } }
      )
      .sort({ totalSales: -1, createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: {
        seller: {
          id: seller._id?.toString() || (seller as any).id,
          name: seller.storeName || seller.name,
          displayName: seller.name,
          storeName: seller.storeName || seller.name,
          storeDescription: seller.storeDescription || seller.bio || "",
          image: seller.photoURL || seller.image || "",
          bio: seller.bio || "",
          location: seller.location || "",
          website: seller.website || "",
          sellerVerified: Boolean(
            seller.sellerVerified || seller.sellerVerification?.status === "verified"
          ),
          joinedAt: seller.createdAt,
          publishedProducts: products.length,
          totalSales: products.reduce((acc, p) => acc + (p.totalSales || 0), 0),
        },
        products: products.map((p) => ({
          ...p,
          id: p._id.toString(),
          _id: p._id.toString(),
          effectivePrice:
            typeof p.discountPrice === "number" && p.discountPrice > 0 && p.discountPrice < p.price
              ? p.discountPrice
              : p.price,
        })),
      },
    });
  })
);

// Authenticated: Get current user's full profile (role & status from MongoDB)
router.get(
  "/me",
  verifyToken,
  asyncHandler(async (req, res) => {
    const user = await collections.users().findOne(buildUserQuery(req.user!.id));
    if (!user) throw new AppError("User not found.", 404);
    res.json({ success: true, data: sanitizeUser(user) });
  })
);

// Authenticated: Update permitted profile fields ONLY (never role/status!)
router.patch(
  "/me",
  verifyToken,
  asyncHandler(async (req, res) => {
    const parsed = updateProfileSchema.parse(req.body);
    const update: Record<string, any> = { updatedAt: new Date() };

    if (parsed.name !== undefined) update.name = parsed.name.trim();
    if (parsed.photoURL !== undefined) {
      update.photoURL = parsed.photoURL.trim();
      update.image = parsed.photoURL.trim();
    }
    if (parsed.phone !== undefined) update.phone = parsed.phone.trim();
    if (parsed.bio !== undefined) update.bio = parsed.bio.trim();
    if (parsed.location !== undefined) update.location = parsed.location.trim();
    if (parsed.website !== undefined) update.website = parsed.website.trim();

    if (req.user!.role === "seller") {
      if (parsed.storeName !== undefined) update.storeName = parsed.storeName.trim();
      if (parsed.storeDescription !== undefined)
        update.storeDescription = parsed.storeDescription.trim();
    }

    await collections.users().updateOne(buildUserQuery(req.user!.id), { $set: update });

    // Keep seller display name/image synced on their products
    if (req.user!.role === "seller" && (update.storeName || update.name || update.photoURL !== undefined)) {
      const productPatch: Record<string, any> = {};
      if (update.storeName) productPatch.sellerName = update.storeName;
      else if (update.name) productPatch.sellerName = update.name;
      if (update.photoURL !== undefined) productPatch.sellerImage = update.photoURL;
      if (Object.keys(productPatch).length > 0) {
        await collections
          .products()
          .updateMany({ sellerId: req.user!.id }, { $set: productPatch });
      }
    }

    const updated = await collections.users().findOne(buildUserQuery(req.user!.id));
    res.json({
      success: true,
      message: "Profile updated successfully.",
      data: sanitizeUser(updated),
    });
  })
);

// Authenticated: Check which sign-in methods are attached (e.g. Google vs password)
router.get(
  "/me/auth-info",
  verifyToken,
  asyncHandler(async (req, res) => {
    const accountsCol = getDb().collection("account");
    const oid = toObjectId(req.user!.id);
    const idCandidates: any[] = [req.user!.id];
    if (oid) idCandidates.push(oid);

    const accounts = await accountsCol
      .find({ userId: { $in: idCandidates } }, { projection: { providerId: 1, password: 1 } })
      .toArray();

    const providers = Array.from(new Set(accounts.map((a: any) => String(a.providerId || ""))));
    const hasPassword = accounts.some(
      (a: any) => a.providerId === "credential" && Boolean(a.password)
    );

    res.json({
      success: true,
      data: { hasPassword, providers },
    });
  })
);

// Authenticated: Change existing password OR set an initial password for Google-only accounts
router.post(
  "/me/change-password",
  verifyToken,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const accountsCol = getDb().collection("account");
    const oid = toObjectId(req.user!.id);
    const idCandidates: any[] = [req.user!.id];
    if (oid) idCandidates.push(oid);

    const credentialAccount = await accountsCol.findOne({
      userId: { $in: idCandidates },
      providerId: "credential",
    });
    const hasPassword = Boolean(credentialAccount?.password);

    const auth = getAuth();
    const headers = fromNodeHeaders(req.headers);

    try {
      if (hasPassword) {
        if (!currentPassword) {
          throw new AppError("Please enter your current password.", 400, "CURRENT_PASSWORD_REQUIRED");
        }
        if (currentPassword === newPassword) {
          throw new AppError("New password must be different from your current password.", 400);
        }
        await auth.api.changePassword({
          headers,
          body: {
            currentPassword,
            newPassword,
            revokeOtherSessions: false,
          },
        });
      } else {
        await auth.api.setPassword({
          headers,
          body: {
            newPassword,
          },
        });
      }
    } catch (err: any) {
      if (err instanceof AppError) throw err;
      const msg = err?.body?.message || err?.message || "Could not update password.";
      throw new AppError(
        msg.toLowerCase().includes("invalid") || msg.toLowerCase().includes("incorrect")
          ? "Current password is incorrect."
          : msg,
        400,
        "PASSWORD_UPDATE_FAILED"
      );
    }

    res.json({
      success: true,
      message: hasPassword
        ? "Password changed successfully."
        : "Password set successfully! You can now sign in with email & password or Google.",
      data: { hasPassword: true },
    });
  })
);

// Authenticated Buyer: Wishlist (Optional 1 — embedded on user doc, deduplicated)
router.get(
  "/me/wishlist",
  verifyToken,
  asyncHandler(async (req, res) => {
    const user = await collections.users().findOne(buildUserQuery(req.user!.id));
    const ids = (Array.isArray(user?.wishlist) ? user!.wishlist : [])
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

    res.json({
      success: true,
      data: products.map((p) => ({
        ...p,
        id: p._id.toString(),
        _id: p._id.toString(),
        effectivePrice:
          typeof p.discountPrice === "number" && p.discountPrice > 0 && p.discountPrice < p.price
            ? p.discountPrice
            : p.price,
      })),
    });
  })
);

router.post(
  "/me/wishlist/:productId",
  verifyToken,
  asyncHandler(async (req, res) => {
    const pid = req.params.productId;
    const oid = toObjectId(pid);
    if (!oid) throw new AppError("Invalid product ID.", 400);

    const product = await collections.products().findOne({ _id: oid, status: "approved" });
    if (!product) throw new AppError("Product not found.", 404);

    await collections
      .users()
      .updateOne(buildUserQuery(req.user!.id), { $addToSet: { wishlist: pid } });

    const updated = await collections.users().findOne(buildUserQuery(req.user!.id));
    res.json({
      success: true,
      message: "Added to wishlist.",
      data: { wishlist: updated?.wishlist || [] },
    });
  })
);

router.delete(
  "/me/wishlist/:productId",
  verifyToken,
  asyncHandler(async (req, res) => {
    const pid = req.params.productId;
    await collections
      .users()
      .updateOne(buildUserQuery(req.user!.id), { $pull: { wishlist: pid } });

    const updated = await collections.users().findOne(buildUserQuery(req.user!.id));
    res.json({
      success: true,
      message: "Removed from wishlist.",
      data: { wishlist: updated?.wishlist || [] },
    });
  })
);

// Authenticated Buyer: Submit Become a Seller Application
router.post(
  "/seller-application",
  verifyToken,
  asyncHandler(async (req, res) => {
    if (req.user!.role === "seller") {
      throw new AppError("You are already an approved Seller.", 400);
    }
    if (req.user!.role === "admin") {
      throw new AppError("Admin accounts cannot submit seller applications.", 400);
    }

    const user = await collections.users().findOne(buildUserQuery(req.user!.id));
    if (user?.sellerApplication?.status === "pending") {
      throw new AppError("You already have a seller application under review.", 409);
    }

    const parsed = sellerApplicationSchema.parse(req.body);
    const application = {
      storeName: parsed.storeName.trim(),
      storeDescription: parsed.storeDescription.trim(),
      portfolioUrl: parsed.portfolioUrl || "",
      specialty: parsed.specialty || "",
      country: parsed.country || "",
      status: "pending" as const,
      submittedAt: new Date(),
      rejectionReason: "",
    };

    await collections
      .users()
      .updateOne(buildUserQuery(req.user!.id), {
        $set: { sellerApplication: application, updatedAt: new Date() },
      });

    res.status(201).json({
      success: true,
      message: "Seller application submitted! Our team will review it shortly.",
      data: application,
    });
  })
);

// Authenticated Seller: Submit Seller Verification Request (Optional 4)
router.post(
  "/seller-verification",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const parsed = verificationRequestSchema.parse(req.body);
    const verification = {
      status: "pending" as const,
      businessName: parsed.businessName.trim(),
      portfolioUrl: parsed.portfolioUrl.trim(),
      notes: parsed.notes.trim(),
      submittedAt: new Date(),
      rejectionReason: "",
    };

    await collections
      .users()
      .updateOne(buildUserQuery(req.user!.id), {
        $set: { sellerVerification: verification, updatedAt: new Date() },
      });

    res.status(201).json({
      success: true,
      message: "Verification request submitted for Admin review.",
      data: verification,
    });
  })
);

// ================= ADMIN ROUTES =================

// Admin: List all users
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const role = String(req.query.role || "all");
    const status = String(req.query.status || "all");
    const q = String(req.query.q || "").trim();

    const match: Record<string, any> = {};
    if (role !== "all") match.role = role;
    if (status !== "all") match.status = status;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      match.$or = [{ name: rx }, { email: rx }];
    }

    const users = await collections.users().find(match).sort({ createdAt: -1 }).toArray();
    res.json({ success: true, data: users.map(sanitizeUser) });
  })
);

// Admin: Change user role (prevent demoting last active admin!)
router.patch(
  "/admin/:id/role",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { role } = z.object({ role: z.enum(["buyer", "seller", "admin"]) }).parse(req.body);
    const target = await collections.users().findOne(buildUserQuery(req.params.id));
    if (!target) throw new AppError("User not found.", 404);

    if (target.role === "admin" && role !== "admin") {
      const activeAdminCount = await collections
        .users()
        .countDocuments({ role: "admin", status: { $ne: "blocked" } });
      if (activeAdminCount <= 1) {
        throw new AppError(
          "Cannot demote the only active Admin account on the platform.",
          400,
          "LAST_ADMIN_PROTECTED"
        );
      }
    }

    await collections
      .users()
      .updateOne(buildUserQuery(req.params.id), { $set: { role, updatedAt: new Date() } });

    res.json({ success: true, message: `User role updated to ${role}.` });
  })
);

// Admin: Block or Unblock user (protect last active admin!)
router.patch(
  "/admin/:id/status",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { status } = z.object({ status: z.enum(["active", "blocked"]) }).parse(req.body);
    const target = await collections.users().findOne(buildUserQuery(req.params.id));
    if (!target) throw new AppError("User not found.", 404);

    if (status === "blocked" && target.role === "admin") {
      const activeAdminCount = await collections
        .users()
        .countDocuments({ role: "admin", status: { $ne: "blocked" } });
      if (activeAdminCount <= 1) {
        throw new AppError(
          "Cannot block the only active Admin account on the platform.",
          400,
          "LAST_ADMIN_PROTECTED"
        );
      }
    }

    await collections
      .users()
      .updateOne(buildUserQuery(req.params.id), { $set: { status, updatedAt: new Date() } });

    res.json({
      success: true,
      message: status === "blocked" ? "User has been blocked." : "User account reactivated.",
    });
  })
);

// Admin: List Seller Applications
router.get(
  "/admin/seller-applications",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (_req, res) => {
    const users = await collections
      .users()
      .find({
        $or: [
          { sellerApplication: { $exists: true, $ne: null } },
          { "sellerVerification.status": { $in: ["pending", "verified", "rejected"] } },
        ],
      })
      .sort({ "sellerApplication.submittedAt": -1, updatedAt: -1 })
      .toArray();

    res.json({ success: true, data: users.map(sanitizeUser) });
  })
);

// Admin: Approve or Reject Seller Application
router.patch(
  "/admin/seller-applications/:id",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { decision, rejectionReason } = z
      .object({
        decision: z.enum(["approved", "rejected"]),
        rejectionReason: z.string().max(400).optional(),
      })
      .parse(req.body);

    const target = await collections.users().findOne(buildUserQuery(req.params.id));
    if (!target || !target.sellerApplication) {
      throw new AppError("Seller application not found.", 404);
    }

    if (decision === "rejected" && (!rejectionReason || rejectionReason.trim().length < 5)) {
      throw new AppError("Please provide a rejection reason (min 5 characters).", 400);
    }

    const update: Record<string, any> = {
      "sellerApplication.status": decision,
      "sellerApplication.reviewedAt": new Date(),
      "sellerApplication.reviewedBy": req.user!.id,
      "sellerApplication.rejectionReason":
        decision === "rejected" ? rejectionReason!.trim() : "",
      updatedAt: new Date(),
    };

    if (decision === "approved") {
      update.role = "seller";
      update.storeName = target.sellerApplication.storeName;
      update.storeDescription = target.sellerApplication.storeDescription;
    }

    await collections.users().updateOne(buildUserQuery(req.params.id), { $set: update });

    res.json({
      success: true,
      message:
        decision === "approved"
          ? "Application approved! User role automatically updated to Seller."
          : "Seller application rejected.",
    });
  })
);

// Admin: Approve or Reject Seller Verification Badge (Optional 4)
router.patch(
  "/admin/seller-verification/:id",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { decision, rejectionReason } = z
      .object({
        decision: z.enum(["verified", "rejected"]),
        rejectionReason: z.string().max(400).optional(),
      })
      .parse(req.body);

    const target = await collections.users().findOne(buildUserQuery(req.params.id));
    if (!target) throw new AppError("Seller not found.", 404);

    const isVerified = decision === "verified";
    await collections.users().updateOne(buildUserQuery(req.params.id), {
      $set: {
        sellerVerified: isVerified,
        "sellerVerification.status": decision,
        "sellerVerification.reviewedAt": new Date(),
        "sellerVerification.reviewedBy": req.user!.id,
        "sellerVerification.rejectionReason": isVerified ? "" : rejectionReason || "",
        updatedAt: new Date(),
      },
    });

    await collections
      .products()
      .updateMany({ sellerId: target._id?.toString() || req.params.id }, { $set: { sellerVerified: isVerified } });

    res.json({
      success: true,
      message: isVerified ? "Seller verified badge granted." : "Verification request rejected.",
    });
  })
);

// ================= PRIVATE PER-USER CART (EMBEDDED ON USER DOC) =================

async function hydrateCartProducts(productIds: string[]) {
  const uniqueIds = Array.from(new Set((productIds || []).filter(Boolean)));
  const oids = uniqueIds.map(toObjectId).filter(Boolean) as any[];
  if (oids.length === 0) return [];

  const products = await collections
    .products()
    .find(
      { _id: { $in: oids }, status: "approved" },
      { projection: { storageKey: 0, "fileMeta.contentBase64": 0 } }
    )
    .toArray();

  const byId = new Map(products.map((p) => [p._id.toString(), p]));
  return uniqueIds
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((p: any) => ({
      productId: p._id.toString(),
      name: p.name,
      slug: p.slug,
      thumbnail: p.thumbnail,
      category: p.categoryName || p.category,
      fileType: p.fileType,
      fileSize: p.fileSize,
      sellerId: p.sellerId,
      sellerName: p.sellerName,
      price: p.price,
      discountPrice: p.discountPrice ?? null,
    }));
}

// Authenticated user: Get own private cart from MongoDB
router.get(
  "/me/cart",
  verifyToken,
  asyncHandler(async (req, res) => {
    const user = await collections.users().findOne(buildUserQuery(req.user!.id), {
      projection: { cart: 1 },
    });
    const items = await hydrateCartProducts(Array.isArray(user?.cart) ? user!.cart : []);
    res.json({ success: true, data: items });
  })
);

// Authenticated user: Replace own private cart (approved product IDs only)
router.put(
  "/me/cart",
  verifyToken,
  asyncHandler(async (req, res) => {
    const { productIds } = z
      .object({ productIds: z.array(z.string().min(4)).max(30) })
      .parse(req.body);

    const uniqueIds = Array.from(new Set(productIds));
    const oids = uniqueIds.map(toObjectId).filter(Boolean) as any[];
    const approved = oids.length
      ? await collections
          .products()
          .find({ _id: { $in: oids }, status: "approved" }, { projection: { _id: 1 } })
          .toArray()
      : [];
    const validIds = approved.map((p) => p._id.toString());

    await collections
      .users()
      .updateOne(buildUserQuery(req.user!.id), {
        $set: { cart: validIds, updatedAt: new Date() },
      });

    const items = await hydrateCartProducts(validIds);
    res.json({ success: true, data: items });
  })
);

// Authenticated user: Clear own private cart
router.delete(
  "/me/cart",
  verifyToken,
  asyncHandler(async (req, res) => {
    await collections
      .users()
      .updateOne(buildUserQuery(req.user!.id), {
        $set: { cart: [], updatedAt: new Date() },
      });
    res.json({ success: true, message: "Cart cleared.", data: [] });
  })
);

// Admin: View all users who currently have items saved in their private carts
router.get(
  "/admin/carts",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (_req, res) => {
    const usersWithCarts = await collections
      .users()
      .find(
        { "cart.0": { $exists: true } },
        { projection: { name: 1, email: 1, role: 1, status: 1, image: 1, photoURL: 1, cart: 1, updatedAt: 1 } }
      )
      .sort({ updatedAt: -1 })
      .toArray();

    const results = await Promise.all(
      usersWithCarts.map(async (u: any) => {
        const items = await hydrateCartProducts(u.cart || []);
        const subtotal =
          Math.round(
            items.reduce(
              (sum, i) =>
                sum +
                (typeof i.discountPrice === "number" &&
                i.discountPrice > 0 &&
                i.discountPrice < i.price
                  ? i.discountPrice
                  : i.price),
              0
            ) * 100
          ) / 100;

        return {
          userId: u.id || u._id.toString(),
          name: u.name,
          email: u.email,
          role: u.role || "buyer",
          status: u.status || "active",
          image: u.photoURL || u.image || "",
          itemCount: items.length,
          subtotal,
          items,
          updatedAt: u.updatedAt,
        };
      })
    );

    res.json({
      success: true,
      data: results.filter((r) => r.itemCount > 0),
    });
  })
);

// Admin: Clear a specific user's saved cart
router.delete(
  "/admin/:id/cart",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const result = await collections
      .users()
      .updateOne(buildUserQuery(req.params.id), {
        $set: { cart: [], updatedAt: new Date() },
      });
    if (result.matchedCount === 0) throw new AppError("User not found.", 404);
    res.json({ success: true, message: "User cart cleared by Admin." });
  })
);

export default router;
