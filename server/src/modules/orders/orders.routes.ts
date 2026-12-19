import { Router } from "express";
import { collections } from "../../config/db.js";
import { verifyToken, verifyAdmin, verifySellerOnly } from "../../middlewares/auth.js";
import { AppError, asyncHandler } from "../../utils/errors.js";
import { toObjectId } from "../../utils/helpers.js";

const router = Router();

// Buyer: List own orders with product update info (Optional 5)
router.get(
  "/my-orders",
  verifyToken,
  asyncHandler(async (req, res) => {
    const orders = await collections
      .orders()
      .find({ buyerId: req.user!.id })
      .sort({ createdAt: -1 })
      .toArray();

    // Hydrate latest version & updateHistory from products for purchased items (Optional 5)
    const productIds = Array.from(
      new Set(
        orders
          .flatMap((o) => o.items || [])
          .map((i) => i.productId)
          .filter(Boolean)
      )
    );
    const productOids = productIds.map(toObjectId).filter(Boolean) as any[];
    const products = productOids.length
      ? await collections
          .products()
          .find(
            { _id: { $in: productOids } },
            { projection: { version: 1, updateHistory: 1, slug: 1 } }
          )
          .toArray()
      : [];
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    const enriched = orders.map((order) => ({
      ...order,
      id: order._id.toString(),
      _id: order._id.toString(),
      items: (order.items || []).map((item) => {
        const latest = productMap.get(item.productId);
        const latestUpdate = latest?.updateHistory?.slice(-1)?.[0] || null;
        const hasNewUpdate =
          latestUpdate &&
          new Date(latestUpdate.updatedAt).getTime() > new Date(order.createdAt).getTime();
        return {
          ...item,
          currentVersion: latest?.version || "1.0.0",
          latestUpdate,
          hasNewUpdate: Boolean(hasNewUpdate),
        };
      }),
    }));

    res.json({ success: true, data: enriched });
  })
);

// Seller: View sales strictly for their own products (paid orders only)
router.get(
  "/seller/sales",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const sellerId = req.user!.id;

    const sales = await collections
      .orders()
      .aggregate([
        {
          $match: {
            paymentStatus: "paid",
            "items.sellerId": sellerId,
          },
        },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
          $project: {
            _id: 0,
            orderId: 1,
            purchaseDate: "$createdAt",
            buyerName: 1,
            paymentStatus: 1,
            productId: "$items.productId",
            productName: "$items.productName",
            thumbnail: "$items.thumbnail",
            quantity: "$items.quantity",
            unitPrice: "$items.unitPrice",
            grossSale: "$items.grossSale",
            commission: "$items.platformCommission",
            netEarnings: "$items.sellerNetEarnings",
          },
        },
        { $sort: { purchaseDate: -1 } },
      ])
      .toArray();

    res.json({ success: true, data: sales });
  })
);

// Seller: Earnings summary (10% commission / 90% net) via MongoDB Aggregation
router.get(
  "/seller/earnings",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const sellerId = req.user!.id;

    const [summary] = await collections
      .orders()
      .aggregate([
        { $match: { paymentStatus: "paid", "items.sellerId": sellerId } },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
          $group: {
            _id: null,
            totalGrossSales: { $sum: "$items.grossSale" },
            totalCommission: { $sum: "$items.platformCommission" },
            totalNetEarnings: { $sum: "$items.sellerNetEarnings" },
            totalUnitsSold: { $sum: "$items.quantity" },
          },
        },
      ])
      .toArray();

    const history = await collections
      .orders()
      .aggregate([
        { $match: { paymentStatus: "paid", "items.sellerId": sellerId } },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
          $project: {
            _id: 0,
            orderId: 1,
            date: "$createdAt",
            productName: "$items.productName",
            grossSale: "$items.grossSale",
            commission: "$items.platformCommission",
            netEarnings: "$items.sellerNetEarnings",
          },
        },
        { $sort: { date: -1 } },
      ])
      .toArray();

    res.json({
      success: true,
      data: {
        summary: {
          totalGrossSales: Math.round((summary?.totalGrossSales || 0) * 100) / 100,
          totalCommission: Math.round((summary?.totalCommission || 0) * 100) / 100,
          totalNetEarnings: Math.round((summary?.totalNetEarnings || 0) * 100) / 100,
          totalUnitsSold: summary?.totalUnitsSold || 0,
          commissionRate: 10,
          sellerShareRate: 90,
        },
        history,
      },
    });
  })
);

// Admin: View all orders with search by Order ID or Buyer Email + status filter
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { q = "", status = "all" } = req.query as Record<string, string>;
    const match: Record<string, any> = {};
    if (status && status !== "all") {
      match.paymentStatus = status;
    }
    if (q.trim()) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      match.$or = [{ orderId: rx }, { buyerEmail: rx }, { buyerName: rx }];
    }

    const orders = await collections
      .orders()
      .find(match)
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: orders.map((o) => ({ ...o, id: o._id.toString(), _id: o._id.toString() })),
    });
  })
);

// Authenticated: Get single order details (Buyer owner or Admin only)
router.get(
  "/:orderId",
  verifyToken,
  asyncHandler(async (req, res) => {
    const order = await collections.orders().findOne({ orderId: req.params.orderId });
    if (!order) throw new AppError("Order not found.", 404);

    if (order.buyerId !== req.user!.id && req.user!.role !== "admin") {
      throw new AppError("You do not have permission to view this order.", 403);
    }

    res.json({
      success: true,
      data: { ...order, id: order._id.toString(), _id: order._id.toString() },
    });
  })
);

export default router;
