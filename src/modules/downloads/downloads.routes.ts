import { Router } from "express";
import multer from "multer";
import { collections } from "../../config/db.js";
import { verifyToken, verifySellerOnly } from "../../middlewares/auth.js";
import { AppError, asyncHandler } from "../../utils/errors.js";
import { generateStorageKey, toObjectId } from "../../utils/helpers.js";

const router = Router();

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8MB inline safe limit for Vercel serverless + MongoDB BSON limit
const ALLOWED_EXT = new Set([
  "zip",
  "pdf",
  "fig",
  "psd",
  "sketch",
  "ai",
  "eps",
  "pptx",
  "key",
  "xd",
  "svg",
  "otf",
  "ttf",
  "html",
  "tsx",
  "js",
  "json",
  "md",
  "txt",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return cb(new Error(`File extension .${ext} is not permitted.`));
    }
    cb(null, true);
  },
});

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Seller: validate & prepare a private digital asset payload (returns storageKey + metadata)
router.post(
  "/upload",
  verifyToken,
  verifySellerOnly,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError("No digital asset file provided.", 400);
    }

    const ext = (req.file.originalname.split(".").pop() || "ZIP").toUpperCase();
    const storageKey = generateStorageKey(req.file.originalname);

    res.json({
      success: true,
      data: {
        storageKey,
        fileName: req.file.originalname,
        fileType: ext,
        fileSize: formatBytes(req.file.size),
        mimeType: req.file.mimetype || "application/octet-stream",
        sizeBytes: req.file.size,
        contentBase64: req.file.buffer.toString("base64"),
      },
    });
  })
);

// Authenticated Buyer (who purchased & paid), Seller owner, or Admin: Secure private download
router.get(
  "/:productId",
  verifyToken,
  asyncHandler(async (req, res) => {
    const oid = toObjectId(req.params.productId);
    if (!oid) throw new AppError("Invalid product ID.", 400);

    const product = await collections.products().findOne({ _id: oid });
    if (!product) throw new AppError("Product not found.", 404);

    const userId = req.user!.id;
    const isAdmin = req.user!.role === "admin";
    const isOwner = product.sellerId === userId;

    if (!isAdmin && !isOwner) {
      const paidOrder = await collections.orders().findOne({
        buyerId: userId,
        paymentStatus: "paid",
        "items.productId": product._id.toString(),
      });

      if (!paidOrder) {
        throw new AppError(
          "Purchase required. You do not own a verified paid license for this product.",
          403,
          "LICENSE_REQUIRED"
        );
      }

      // Track download activity on the buyer's paid order item
      await collections.orders().updateOne(
        { _id: paidOrder._id, "items.productId": product._id.toString() },
        {
          $set: { "items.$.lastDownloadedAt": new Date(), updatedAt: new Date() },
          $inc: { "items.$.downloadCount": 1 },
        }
      );
    }

    // If actual uploaded bytes exist, stream them directly
    if (product.fileMeta?.contentBase64) {
      const buffer = Buffer.from(product.fileMeta.contentBase64, "base64");
      res.setHeader(
        "Content-Type",
        product.fileMeta.mimeType || "application/octet-stream"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${product.fileMeta.fileName.replace(/"/g, "")}"`
      );
      res.setHeader("Content-Length", buffer.length);
      return res.send(buffer);
    }

    // For seeded/catalog products without binary blob, stream a real structured license & starter package manifest
    const manifest = [
      "================================================================",
      "PIXELMART DIGITAL PRODUCT LICENSE & ASSET PACKAGE",
      "================================================================",
      `Product:       ${product.name}`,
      `Category:      ${product.categoryName || product.category}`,
      `Version:       ${product.version || "1.0.0"}`,
      `Creator:       ${product.sellerName}`,
      `File Format:   ${product.fileType} (${product.fileSize})`,
      `Storage Key:   ${product.storageKey}`,
      `Licensed To:   ${req.user!.name} <${req.user!.email}>`,
      `Downloaded At: ${new Date().toISOString()}`,
      "",
      "Included Package Notes:",
      product.shortDescription,
      "",
      product.fullDescription,
      "",
      "License Terms:",
      "Standard Commercial License granted by PixelMart Marketplace.",
      "Redistribution or resale of source files as standalone assets is prohibited.",
      "================================================================",
    ].join("\n");

    const fileName = `${product.slug || "pixelmart-asset"}-v${product.version || "1.0.0"}-license.txt`;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.send(manifest);
  })
);

export default router;
