import { Router } from "express";
import { collections } from "../../config/db.js";
import { verifyToken, verifyAdmin, verifySellerOnly } from "../../middlewares/auth.js";
import { asyncHandler } from "../../utils/errors.js";

const router = Router();

function formatMonthLabel(year: number, month: number): string {
  const date = new Date(year, month - 1, 1);
  return date.toLocaleString("en-US", { month: "short", year: "2-digit" });
}

// Buyer Dashboard Overview (100% real MongoDB aggregation on buyer's own data)
router.get(
  "/buyer",
  verifyToken,
  asyncHandler(async (req, res) => {
    const buyerId = req.user!.id;

    const [orderStats] = await collections
      .orders()
      .aggregate([
        { $match: { buyerId, paymentStatus: "paid" } },
        {
          $group: {
            _id: null,
            totalPurchases: { $sum: 1 },
            totalSpent: { $sum: "$finalAmount" },
            downloadableProducts: { $sum: { $size: "$items" } },
          },
        },
      ])
      .toArray();

    const totalReviews = await collections.reviews().countDocuments({ buyerId });

    const recentPurchases = await collections
      .orders()
      .find({ buyerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray();

    const recentDownloads = await collections
      .orders()
      .aggregate([
        { $match: { buyerId, paymentStatus: "paid" } },
        { $unwind: "$items" },
        { $match: { "items.lastDownloadedAt": { $ne: null } } },
        { $sort: { "items.lastDownloadedAt": -1 } },
        { $limit: 5 },
        {
          $project: {
            _id: 0,
            orderId: 1,
            productId: "$items.productId",
            productName: "$items.productName",
            thumbnail: "$items.thumbnail",
            fileType: "$items.fileType",
            lastDownloadedAt: "$items.lastDownloadedAt",
            downloadCount: "$items.downloadCount",
          },
        },
      ])
      .toArray();

    const spendingByMonth = await collections
      .orders()
      .aggregate([
        { $match: { buyerId, paymentStatus: "paid" } },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            spent: { $sum: "$finalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
        { $limit: 6 },
      ])
      .toArray();

    res.json({
      success: true,
      data: {
        stats: {
          totalPurchases: orderStats?.totalPurchases || 0,
          totalSpent: Math.round((orderStats?.totalSpent || 0) * 100) / 100,
          downloadableProducts: orderStats?.downloadableProducts || 0,
          totalReviews,
        },
        recentPurchases: recentPurchases.map((o) => ({
          ...o,
          id: o._id.toString(),
          _id: o._id.toString(),
        })),
        recentDownloads,
        monthlySpending: spendingByMonth.map((m) => ({
          month: formatMonthLabel(m._id.year, m._id.month),
          spent: Math.round(m.spent * 100) / 100,
          orders: m.orders,
        })),
      },
    });
  })
);

// Seller Dashboard Overview (MongoDB aggregation strictly for seller's own products & paid orders)
router.get(
  "/seller",
  verifyToken,
  verifySellerOnly,
  asyncHandler(async (req, res) => {
    const sellerId = req.user!.id;

    const [productStats] = await collections
      .products()
      .aggregate([
        { $match: { sellerId } },
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            approvedProducts: {
              $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] },
            },
            pendingProducts: {
              $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
            },
            rejectedProducts: {
              $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
            },
            avgRating: {
              $avg: { $cond: [{ $gt: ["$averageRating", 0] }, "$averageRating", null] },
            },
          },
        },
      ])
      .toArray();

    const [salesStats] = await collections
      .orders()
      .aggregate([
        { $match: { paymentStatus: "paid", "items.sellerId": sellerId } },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
          $group: {
            _id: null,
            totalSales: { $sum: "$items.quantity" },
            grossSales: { $sum: "$items.grossSale" },
            estimatedEarnings: { $sum: "$items.sellerNetEarnings" },
            platformCommission: { $sum: "$items.platformCommission" },
          },
        },
      ])
      .toArray();

    const monthlyRaw = await collections
      .orders()
      .aggregate([
        { $match: { paymentStatus: "paid", "items.sellerId": sellerId } },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            sales: { $sum: "$items.quantity" },
            grossRevenue: { $sum: "$items.grossSale" },
            netEarnings: { $sum: "$items.sellerNetEarnings" },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
        { $limit: 12 },
      ])
      .toArray();

    const bestSellingProducts = await collections
      .products()
      .find(
        { sellerId, status: { $in: ["approved", "archived"] } },
        { projection: { storageKey: 0, "fileMeta.contentBase64": 0 } }
      )
      .sort({ totalSales: -1, averageRating: -1 })
      .limit(5)
      .toArray();

    res.json({
      success: true,
      data: {
        stats: {
          totalProducts: productStats?.totalProducts || 0,
          approvedProducts: productStats?.approvedProducts || 0,
          pendingProducts: productStats?.pendingProducts || 0,
          rejectedProducts: productStats?.rejectedProducts || 0,
          totalSales: salesStats?.totalSales || 0,
          grossSales: Math.round((salesStats?.grossSales || 0) * 100) / 100,
          estimatedEarnings: Math.round((salesStats?.estimatedEarnings || 0) * 100) / 100,
          platformCommission: Math.round((salesStats?.platformCommission || 0) * 100) / 100,
          averageRating: productStats?.avgRating
            ? Math.round(productStats.avgRating * 10) / 10
            : 0,
        },
        monthlyStats: monthlyRaw.map((m) => ({
          month: formatMonthLabel(m._id.year, m._id.month),
          sales: m.sales,
          grossRevenue: Math.round(m.grossRevenue * 100) / 100,
          netEarnings: Math.round(m.netEarnings * 100) / 100,
        })),
        bestSellingProducts: bestSellingProducts.map((p) => ({
          ...p,
          id: p._id.toString(),
          _id: p._id.toString(),
        })),
      },
    });
  })
);

// Admin Dashboard Overview (Full platform MongoDB Aggregation Pipelines)
router.get(
  "/admin",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (_req, res) => {
    const [userCounts] = await collections
      .users()
      .aggregate([
        {
          $group: {
            _id: null,
            totalUsers: { $sum: 1 },
            totalSellers: { $sum: { $cond: [{ $eq: ["$role", "seller"] }, 1, 0] } },
            totalBuyers: { $sum: { $cond: [{ $eq: ["$role", "buyer"] }, 1, 0] } },
            blockedUsers: { $sum: { $cond: [{ $eq: ["$status", "blocked"] }, 1, 0] } },
            pendingSellerApps: {
              $sum: { $cond: [{ $eq: ["$sellerApplication.status", "pending"] }, 1, 0] },
            },
          },
        },
      ])
      .toArray();

    const [productCounts] = await collections
      .products()
      .aggregate([
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            approvedProducts: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
            pendingApprovals: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
            rejectedProducts: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
          },
        },
      ])
      .toArray();

    const [orderCounts] = await collections
      .orders()
      .aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            paidOrders: { $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] } },
            verifiedGrossRevenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$finalAmount", 0],
              },
            },
          },
        },
      ])
      .toArray();

    const monthlyRevenueRaw = await collections
      .orders()
      .aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            orders: { $sum: 1 },
            revenue: { $sum: "$finalAmount" },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
        { $limit: 12 },
      ])
      .toArray();

    const userRegistrationsRaw = await collections
      .users()
      .aggregate([
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            users: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
        { $limit: 12 },
      ])
      .toArray();

    const categoryDistributionRaw = await collections
      .products()
      .aggregate([
        {
          $group: {
            _id: { $ifNull: ["$categoryName", "$category"] },
            count: { $sum: 1 },
            sales: { $sum: "$totalSales" },
          },
        },
        { $sort: { count: -1 } },
      ])
      .toArray();

    const verifiedGrossRevenue = Math.round((orderCounts?.verifiedGrossRevenue || 0) * 100) / 100;

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers: userCounts?.totalUsers || 0,
          totalSellers: userCounts?.totalSellers || 0,
          totalBuyers: userCounts?.totalBuyers || 0,
          blockedUsers: userCounts?.blockedUsers || 0,
          pendingSellerApps: userCounts?.pendingSellerApps || 0,
          totalProducts: productCounts?.totalProducts || 0,
          approvedProducts: productCounts?.approvedProducts || 0,
          pendingApprovals: productCounts?.pendingApprovals || 0,
          rejectedProducts: productCounts?.rejectedProducts || 0,
          totalOrders: orderCounts?.totalOrders || 0,
          paidOrders: orderCounts?.paidOrders || 0,
          verifiedGrossRevenue,
          platformCommission: Math.round(verifiedGrossRevenue * 0.1 * 100) / 100,
        },
        monthlyRevenue: monthlyRevenueRaw.map((m) => ({
          month: formatMonthLabel(m._id.year, m._id.month),
          orders: m.orders,
          revenue: Math.round(m.revenue * 100) / 100,
        })),
        userRegistrations: userRegistrationsRaw.map((u) => ({
          month: formatMonthLabel(u._id.year, u._id.month),
          users: u.users,
        })),
        categoryDistribution: categoryDistributionRaw.map((c) => ({
          category: c._id || "Uncategorized",
          count: c.count,
          sales: c.sales,
        })),
      },
    });
  })
);

export default router;
