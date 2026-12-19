import { Router, Request, Response } from "express";
import Stripe from "stripe";
import { z } from "zod";
import { collections } from "../../config/db.js";
import { env } from "../../config/env.js";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.js";
import { AppError, asyncHandler } from "../../utils/errors.js";
import { generateOrderId, roundMoney, toObjectId } from "../../utils/helpers.js";
import {
  getCouponsList,
  calculateCouponDiscount,
} from "../categories/categories.routes.js";
import type { OrderItem } from "../../types/index.js";

const router = Router();

let stripeClient: Stripe | null = null;
function getStripe(): Stripe {
  if (!env.stripeSecretKey) {
    throw new AppError(
      "Stripe is not configured on the server yet. Please set STRIPE_SECRET_KEY in backend environment variables.",
      503,
      "STRIPE_NOT_CONFIGURED"
    );
  }
  if (!stripeClient) {
    stripeClient = new Stripe(env.stripeSecretKey);
  }
  return stripeClient;
}

const createSessionSchema = z.object({
  productIds: z.array(z.string().min(4)).min(1).max(20),
  couponCode: z.string().max(24).optional(),
});

// Helper: finalize a verified paid order atomically (idempotent!)
async function finalizePaidOrder(
  orderId: string,
  stripeSession: Stripe.Checkout.Session,
  verifiedVia: string
) {
  const order = await collections.orders().findOne({ orderId });
  if (!order) throw new AppError("Order not found.", 404);

  if (order.paymentStatus === "paid") {
    return order; // Already finalized — idempotent
  }

  const now = new Date();
  const txId =
    typeof stripeSession.payment_intent === "string"
      ? stripeSession.payment_intent
      : stripeSession.id;

  const updatedOrder = await collections.orders().findOneAndUpdate(
    { orderId, paymentStatus: { $ne: "paid" } },
    {
      $set: {
        paymentStatus: "paid",
        orderStatus: "completed",
        transactionId: txId,
        stripeSessionId: stripeSession.id,
        validationDate: now,
        updatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedOrder) {
    return await collections.orders().findOne({ orderId });
  }

  // Record verified payment
  await collections.payments().updateOne(
    { orderId },
    {
      $set: {
        transactionId: txId,
        stripeSessionId: stripeSession.id,
        paymentIntentId:
          typeof stripeSession.payment_intent === "string"
            ? stripeSession.payment_intent
            : undefined,
        status: "paid",
        validationDetails: {
          mode: stripeSession.mode,
          paymentStatus: stripeSession.payment_status,
          currency: stripeSession.currency?.toUpperCase() || "USD",
          amountTotal: stripeSession.amount_total ? stripeSession.amount_total / 100 : order.finalAmount,
          verifiedVia,
        },
        validationDate: now,
        updatedAt: now,
      },
    }
  );

  // Increment totalSales on every purchased product
  for (const item of order.items) {
    const pOid = toObjectId(item.productId);
    if (pOid) {
      await collections
        .products()
        .updateOne({ _id: pOid }, { $inc: { totalSales: item.quantity || 1 }, $set: { updatedAt: now } });
    }
  }

  // Mark coupon usage if applied
  if (order.couponCode) {
    await collections.categories().updateOne(
      { slug: "__system_coupons__", "coupons.code": order.couponCode },
      {
        $inc: { "coupons.$.usedCount": 1 },
        $addToSet: { "coupons.$.usedBy": order.buyerId },
        $set: { updatedAt: now },
      }
    );
  }

  return updatedOrder;
}

// Create Stripe Checkout Session (backend calculates prices, discount, commission!)
router.post(
  "/stripe/create-session",
  verifyToken,
  asyncHandler(async (req, res) => {
    const parsed = createSessionSchema.parse(req.body);
    const uniqueIds = Array.from(new Set(parsed.productIds));
    const oids = uniqueIds.map(toObjectId).filter(Boolean) as any[];
    if (oids.length === 0) {
      throw new AppError("No valid products selected for checkout.", 400);
    }

    const products = await collections
      .products()
      .find({ _id: { $in: oids }, status: "approved" })
      .toArray();

    if (products.length === 0) {
      throw new AppError("Selected products are unavailable or not approved.", 400);
    }

    // Prevent sellers from buying their own products
    const ownProduct = products.find((p) => p.sellerId === req.user!.id);
    if (ownProduct) {
      throw new AppError(
        `You cannot purchase your own product ("${ownProduct.name}").`,
        400
      );
    }

    const items: OrderItem[] = products.map((p) => {
      const unitPrice =
        typeof p.discountPrice === "number" && p.discountPrice > 0 && p.discountPrice < p.price
          ? roundMoney(p.discountPrice)
          : roundMoney(p.price);
      const grossSale = unitPrice;
      const platformCommission = roundMoney(grossSale * 0.1);
      const sellerNetEarnings = roundMoney(grossSale - platformCommission);

      return {
        productId: p._id.toString(),
        productName: p.name,
        thumbnail: p.thumbnail,
        category: p.categoryName || p.category,
        fileType: p.fileType,
        fileSize: p.fileSize,
        sellerId: p.sellerId,
        sellerName: p.sellerName,
        quantity: 1,
        unitPrice,
        regularPrice: roundMoney(p.price),
        grossSale,
        platformCommission,
        sellerNetEarnings,
        downloadCount: 0,
        lastDownloadedAt: null,
      };
    });

    const subtotal = roundMoney(items.reduce((sum, i) => sum + i.grossSale, 0));
    let discount = 0;
    let appliedCoupon: string | null = null;

    if (parsed.couponCode && parsed.couponCode.trim()) {
      const normalized = parsed.couponCode.trim().toUpperCase();
      const coupons = await getCouponsList();
      const coupon = coupons.find((c) => c.code === normalized);
      if (!coupon) throw new AppError("Invalid coupon code.", 400);
      const check = calculateCouponDiscount(coupon, subtotal, req.user!.id);
      if (!check.valid) throw new AppError(check.message || "Coupon not valid.", 400);
      discount = check.discount;
      appliedCoupon = coupon.code;
    }

    const finalAmount = roundMoney(Math.max(subtotal - discount, 0.5));
    const orderId = generateOrderId();
    const now = new Date();
    const stripe = getStripe();

    // Calculate proportional discount multiplier so Stripe line_items match exact finalAmount
    const discountRatio = subtotal > 0 ? finalAmount / subtotal : 1;
    let allocatedCents = 0;
    const totalTargetCents = Math.round(finalAmount * 100);

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((item, idx) => {
      let unitCents: number;
      if (idx === items.length - 1) {
        unitCents = Math.max(totalTargetCents - allocatedCents, 50);
      } else {
        unitCents = Math.max(Math.round(item.unitPrice * discountRatio * 100), 50);
        allocatedCents += unitCents;
      }

      return {
        price_data: {
          currency: "usd",
          product_data: {
            name: item.productName,
            description: `${item.category} · ${item.fileType} (${item.fileSize})`,
            images: item.thumbnail?.startsWith("http") ? [item.thumbnail] : undefined,
          },
          unit_amount: unitCents,
        },
        quantity: 1,
      };
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: req.user!.email,
      line_items: lineItems,
      success_url: `${env.clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&order_id=${encodeURIComponent(orderId)}`,
      cancel_url: `${env.clientUrl}/payment/cancelled?order_id=${encodeURIComponent(orderId)}`,
      metadata: {
        orderId,
        buyerId: req.user!.id,
        couponCode: appliedCoupon || "",
      },
    });

    // Save pending order & pending payment record
    await collections.orders().insertOne({
      orderId,
      buyerId: req.user!.id,
      buyerName: req.user!.name,
      buyerEmail: req.user!.email,
      items,
      subtotal,
      discount,
      couponCode: appliedCoupon,
      finalAmount,
      currency: "USD",
      paymentGateway: "stripe",
      paymentStatus: "pending",
      orderStatus: "pending",
      stripeSessionId: session.id,
      transactionId: session.id,
      validationDate: null,
      createdAt: now,
      updatedAt: now,
    });

    await collections.payments().insertOne({
      transactionId: session.id,
      orderId,
      buyerId: req.user!.id,
      buyerEmail: req.user!.email,
      gateway: "stripe",
      stripeSessionId: session.id,
      amount: finalAmount,
      currency: "USD",
      status: "pending",
      validationDate: null,
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json({
      success: true,
      data: {
        orderId,
        sessionId: session.id,
        url: session.url,
        subtotal,
        discount,
        finalAmount,
      },
    });
  })
);

// Verify Stripe Checkout Session after redirect (server-side verification!)
router.post(
  "/stripe/verify",
  verifyToken,
  asyncHandler(async (req, res) => {
    const { sessionId, orderId } = z
      .object({
        sessionId: z.string().min(5),
        orderId: z.string().min(4),
      })
      .parse(req.body);

    const order = await collections.orders().findOne({ orderId });
    if (!order) throw new AppError("Order not found.", 404);
    if (order.buyerId !== req.user!.id && req.user!.role !== "admin") {
      throw new AppError("Unauthorized to verify this order.", 403);
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.metadata?.orderId && session.metadata.orderId !== orderId) {
      throw new AppError("Payment session does not match order ID.", 400);
    }

    if (session.payment_status === "paid") {
      const finalized = await finalizePaidOrder(orderId, session, "stripe_session_retrieve");
      return res.json({
        success: true,
        status: "paid",
        message: "Payment verified! Your digital assets are ready to download.",
        data: finalized,
      });
    }

    if (session.status === "expired") {
      await collections.orders().updateOne(
        { orderId, paymentStatus: "pending" },
        { $set: { paymentStatus: "failed", orderStatus: "failed", updatedAt: new Date() } }
      );
      await collections.payments().updateOne(
        { orderId, status: "pending" },
        { $set: { status: "failed", updatedAt: new Date() } }
      );
      return res.json({
        success: false,
        status: "failed",
        message: "Payment session expired.",
      });
    }

    res.json({
      success: false,
      status: session.payment_status || "pending",
      message: "Payment is still processing.",
    });
  })
);

// Mark order as cancelled when Stripe redirects to cancel_url
router.post(
  "/stripe/cancel",
  verifyToken,
  asyncHandler(async (req, res) => {
    const { orderId } = z.object({ orderId: z.string().min(4) }).parse(req.body);
    const order = await collections.orders().findOne({ orderId, buyerId: req.user!.id });
    if (order && order.paymentStatus === "pending") {
      await collections.orders().updateOne(
        { orderId },
        { $set: { paymentStatus: "cancelled", orderStatus: "cancelled", updatedAt: new Date() } }
      );
      await collections.payments().updateOne(
        { orderId },
        { $set: { status: "cancelled", updatedAt: new Date() } }
      );
    }
    res.json({ success: true, message: "Order marked as cancelled." });
  })
);

// Stripe Webhook Handler (exported separately so index.ts mounts express.raw BEFORE express.json)
export async function handleStripeWebhook(req: Request, res: Response) {
  const sig = req.headers["stripe-signature"];
  if (!sig || !env.stripeWebhookSecret || !env.stripeSecretKey) {
    return res.status(400).send("Webhook signature or secret missing.");
  }

  try {
    const stripe = getStripe();
    const event = stripe.webhooks.constructEvent(req.body, sig, env.stripeWebhookSecret);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      if (orderId && session.payment_status === "paid") {
        await finalizePaidOrder(orderId, session, "stripe_webhook");
      }
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      if (orderId) {
        await collections.orders().updateOne(
          { orderId, paymentStatus: "pending" },
          { $set: { paymentStatus: "failed", orderStatus: "failed", updatedAt: new Date() } }
        );
        await collections.payments().updateOne(
          { orderId, status: "pending" },
          { $set: { status: "failed", updatedAt: new Date() } }
        );
      }
    }

    res.json({ received: true });
  } catch (err: any) {
    console.error("[Stripe Webhook Error]", err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
}

// Admin: View all payments (search by transactionId, filter by status)
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { q = "", status = "all" } = req.query as Record<string, string>;
    const match: Record<string, any> = {};
    if (status && status !== "all") match.status = status;
    if (q.trim()) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      match.$or = [{ transactionId: rx }, { orderId: rx }, { buyerEmail: rx }];
    }

    const payments = await collections
      .payments()
      .find(match)
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: payments.map((p) => ({ ...p, id: p._id.toString(), _id: p._id.toString() })),
    });
  })
);

export default router;
