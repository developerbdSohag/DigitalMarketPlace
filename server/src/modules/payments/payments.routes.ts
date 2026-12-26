import { Router, Request, Response } from "express";
import Stripe from "stripe";
import crypto from "crypto";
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

function getSslCommerzBaseUrl(): string {
  return env.sslcommerzIsLive
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";
}

function isSslCommerzConfigured(): boolean {
  return Boolean(env.sslcommerzStoreId && env.sslcommerzStorePasswd);
}

const createSessionSchema = z.object({
  productIds: z.array(z.string().min(4)).min(1).max(20),
  couponCode: z.string().max(24).optional(),
});

// Helper: build server-verified order items, subtotal, coupon discount, and finalAmount
async function buildVerifiedOrder(
  userId: string,
  productIds: string[],
  couponCode?: string
) {
  const uniqueIds = Array.from(new Set(productIds));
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

  const ownProduct = products.find((p) => p.sellerId === userId);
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

  if (couponCode && couponCode.trim()) {
    const normalized = couponCode.trim().toUpperCase();
    const coupons = await getCouponsList();
    const coupon = coupons.find((c) => c.code === normalized);
    if (!coupon) throw new AppError("Invalid coupon code.", 400);
    const check = calculateCouponDiscount(coupon, subtotal, userId);
    if (!check.valid) throw new AppError(check.message || "Coupon not valid.", 400);
    discount = check.discount;
    appliedCoupon = coupon.code;
  }

  const finalAmount = roundMoney(Math.max(subtotal - discount, 0.5));
  return { items, subtotal, discount, appliedCoupon, finalAmount };
}

// Helper: finalize a verified paid order atomically (shared & idempotent for both gateways!)
async function finalizeOrderAtomic(
  orderId: string,
  txId: string,
  validationDetails: {
    mode?: string;
    paymentStatus?: string;
    currency?: string;
    amountTotal?: number;
    verifiedVia?: string;
    valId?: string;
    bankTranId?: string;
    cardType?: string;
  },
  extraOrderFields: Record<string, any> = {},
  extraPaymentFields: Record<string, any> = {}
) {
  const order = await collections.orders().findOne({ orderId });
  if (!order) throw new AppError("Order not found.", 404);

  if (order.paymentStatus === "paid") {
    return order;
  }

  const now = new Date();
  const updatedOrder = await collections.orders().findOneAndUpdate(
    { orderId, paymentStatus: { $ne: "paid" } },
    {
      $set: {
        paymentStatus: "paid",
        orderStatus: "completed",
        transactionId: txId,
        validationDate: now,
        updatedAt: now,
        ...extraOrderFields,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedOrder) {
    return await collections.orders().findOne({ orderId });
  }

  await collections.payments().updateOne(
    { orderId },
    {
      $set: {
        transactionId: txId,
        status: "paid",
        validationDetails,
        validationDate: now,
        updatedAt: now,
        ...extraPaymentFields,
      },
    }
  );

  for (const item of order.items) {
    const pOid = toObjectId(item.productId);
    if (pOid) {
      await collections.products().updateOne(
        { _id: pOid },
        { $inc: { totalSales: item.quantity || 1 }, $set: { updatedAt: now } }
      );
    }
  }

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

  // Clear the buyer's saved cart atomically after verified payment
  const buyerOid = toObjectId(order.buyerId);
  await collections.users().updateOne(
    buyerOid ? { $or: [{ _id: buyerOid }, { id: order.buyerId as any }] } : ({ id: order.buyerId } as any),
    { $set: { cart: [], updatedAt: now } }
  );

  return updatedOrder;
}

async function markOrderStatus(orderId: string, status: "failed" | "cancelled") {
  if (!orderId) return;
  const now = new Date();
  await collections.orders().updateOne(
    { orderId, paymentStatus: "pending" },
    { $set: { paymentStatus: status, orderStatus: status, updatedAt: now } }
  );
  await collections.payments().updateOne(
    { orderId, status: "pending" },
    { $set: { status, updatedAt: now } }
  );
}

// Public: Discover which payment gateways are configured on this server
router.get("/gateways", (_req, res) => {
  res.json({
    success: true,
    data: {
      sslcommerz: isSslCommerzConfigured(),
      sslcommerzMode: env.sslcommerzIsLive ? "live" : "sandbox",
      sslcommerzCurrency: env.sslcommerzCurrency,
      usdToBdtRate: env.usdToBdtRate,
      stripe: Boolean(env.stripeSecretKey),
    },
  });
});

// ================= SSLCOMMERZ INTEGRATION =================

// Helper: Validate SSLCommerz payment directly with SSLCommerz Validation API
async function validateSslCommerzTransaction(valId: string) {
  const endpoint =
    `${getSslCommerzBaseUrl()}/validator/api/validationserverAPI.php` +
    `?val_id=${encodeURIComponent(valId)}` +
    `&store_id=${encodeURIComponent(env.sslcommerzStoreId)}` +
    `&store_passwd=${encodeURIComponent(env.sslcommerzStorePasswd)}` +
    `&v=1&format=json`;

  const response = await fetch(endpoint, { method: "GET" });
  if (!response.ok) {
    throw new AppError("Failed to contact SSLCommerz validation server.", 502);
  }
  return (await response.json()) as Record<string, any>;
}

// Initiate SSLCommerz Payment Session (server calculates totals & calls SSLCommerz v4 API)
router.post(
  "/sslcommerz/init",
  verifyToken,
  asyncHandler(async (req, res) => {
    if (!isSslCommerzConfigured()) {
      throw new AppError(
        "SSLCommerz is not configured on the server yet. Please set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWD in backend environment variables.",
        503,
        "SSLCOMMERZ_NOT_CONFIGURED"
      );
    }

    const parsed = createSessionSchema.parse(req.body);
    const { items, subtotal, discount, appliedCoupon, finalAmount } =
      await buildVerifiedOrder(req.user!.id, parsed.productIds, parsed.couponCode);

    const orderId = generateOrderId();
    const tranId = `TX-${orderId}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const now = new Date();

    const currency = env.sslcommerzCurrency === "USD" ? "USD" : "BDT";
    const gatewayAmount =
      currency === "BDT"
        ? Math.max(roundMoney(finalAmount * env.usdToBdtRate), 10)
        : Math.max(finalAmount, 1);

    const form = new URLSearchParams({
      store_id: env.sslcommerzStoreId,
      store_passwd: env.sslcommerzStorePasswd,
      total_amount: gatewayAmount.toFixed(2),
      currency,
      tran_id: tranId,
      success_url: `${env.betterAuthUrl}/api/v1/payments/sslcommerz/success?order_id=${encodeURIComponent(orderId)}`,
      fail_url: `${env.betterAuthUrl}/api/v1/payments/sslcommerz/fail?order_id=${encodeURIComponent(orderId)}`,
      cancel_url: `${env.betterAuthUrl}/api/v1/payments/sslcommerz/cancel?order_id=${encodeURIComponent(orderId)}`,
      ipn_url: `${env.betterAuthUrl}/api/v1/payments/sslcommerz/ipn`,
      shipping_method: "NO",
      product_name: items
        .map((i) => i.productName)
        .join(", ")
        .slice(0, 200),
      product_category: "Digital Goods",
      product_profile: "non-physical-goods",
      cus_name: req.user!.name || "PixelMart Buyer",
      cus_email: req.user!.email,
      cus_add1: "Dhaka, Bangladesh",
      cus_city: "Dhaka",
      cus_state: "Dhaka",
      cus_postcode: "1213",
      cus_country: "Bangladesh",
      cus_phone: "01700000000",
      value_a: orderId,
      value_b: req.user!.id,
    });

    const initResp = await fetch(`${getSslCommerzBaseUrl()}/gwprocess/v4/api.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });

    const initJson = (await initResp.json().catch(() => null)) as Record<string, any> | null;
    if (!initResp.ok || !initJson?.GatewayPageURL || initJson?.status !== "SUCCESS") {
      throw new AppError(
        initJson?.failedreason || "Unable to initiate SSLCommerz payment session.",
        502,
        "SSLCOMMERZ_INIT_FAILED"
      );
    }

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
      paymentGateway: "sslcommerz",
      paymentStatus: "pending",
      orderStatus: "pending",
      transactionId: tranId,
      validationDate: null,
      createdAt: now,
      updatedAt: now,
    });

    await collections.payments().insertOne({
      transactionId: tranId,
      orderId,
      buyerId: req.user!.id,
      buyerEmail: req.user!.email,
      gateway: "sslcommerz",
      amount: finalAmount,
      currency: "USD",
      status: "pending",
      validationDetails: {
        mode: env.sslcommerzIsLive ? "live" : "sandbox",
        currency,
        amountTotal: gatewayAmount,
      },
      validationDate: null,
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json({
      success: true,
      data: {
        orderId,
        tranId,
        url: initJson.GatewayPageURL,
        subtotal,
        discount,
        finalAmount,
        gatewayAmount,
        gatewayCurrency: currency,
      },
    });
  })
);

// SSLCommerz Success Callback (validates directly with SSLCommerz server before marking PAID!)
async function handleSslCommerzSuccess(req: Request, res: Response) {
  const payload = { ...(req.query || {}), ...(req.body || {}) } as Record<string, any>;
  const orderId = String(payload.value_a || payload.order_id || "");
  const valId = String(payload.val_id || "");
  const tranId = String(payload.tran_id || "");

  if (!orderId || !valId || !isSslCommerzConfigured()) {
    await markOrderStatus(orderId, "failed");
    return res.redirect(
      303,
      `${env.clientUrl}/payment/failed?gateway=sslcommerz&order_id=${encodeURIComponent(orderId)}`
    );
  }

  try {
    const order = await collections.orders().findOne({ orderId });
    if (!order) {
      return res.redirect(303, `${env.clientUrl}/payment/failed?gateway=sslcommerz`);
    }

    const validation = await validateSslCommerzTransaction(valId);
    const isValidStatus =
      validation.status === "VALID" || validation.status === "VALIDATED";
    const matchesTran = !tranId || validation.tran_id === tranId || validation.tran_id === order.transactionId;

    if (!isValidStatus || !matchesTran) {
      await markOrderStatus(orderId, "failed");
      return res.redirect(
        303,
        `${env.clientUrl}/payment/failed?gateway=sslcommerz&order_id=${encodeURIComponent(orderId)}`
      );
    }

    await finalizeOrderAtomic(orderId, validation.tran_id || tranId || valId, {
      mode: env.sslcommerzIsLive ? "live" : "sandbox",
      paymentStatus: validation.status,
      currency: validation.currency || env.sslcommerzCurrency,
      amountTotal: Number(validation.amount) || order.finalAmount,
      verifiedVia: "sslcommerz_validation_api",
      valId,
      bankTranId: validation.bank_tran_id,
      cardType: validation.card_type,
    });

    return res.redirect(
      303,
      `${env.clientUrl}/payment/success?gateway=sslcommerz&order_id=${encodeURIComponent(
        orderId
      )}&tran_id=${encodeURIComponent(validation.tran_id || tranId)}`
    );
  } catch (err) {
    console.error("[SSLCommerz Success Validation Error]", err);
    return res.redirect(
      303,
      `${env.clientUrl}/payment/failed?gateway=sslcommerz&order_id=${encodeURIComponent(orderId)}`
    );
  }
}

router.post("/sslcommerz/success", handleSslCommerzSuccess);
router.get("/sslcommerz/success", handleSslCommerzSuccess);

// SSLCommerz Fail Callback
async function handleSslCommerzFail(req: Request, res: Response) {
  const payload = { ...(req.query || {}), ...(req.body || {}) } as Record<string, any>;
  const orderId = String(payload.value_a || payload.order_id || "");
  await markOrderStatus(orderId, "failed");
  return res.redirect(
    303,
    `${env.clientUrl}/payment/failed?gateway=sslcommerz&order_id=${encodeURIComponent(orderId)}`
  );
}

router.post("/sslcommerz/fail", handleSslCommerzFail);
router.get("/sslcommerz/fail", handleSslCommerzFail);

// SSLCommerz Cancel Callback
async function handleSslCommerzCancel(req: Request, res: Response) {
  const payload = { ...(req.query || {}), ...(req.body || {}) } as Record<string, any>;
  const orderId = String(payload.value_a || payload.order_id || "");
  await markOrderStatus(orderId, "cancelled");
  return res.redirect(
    303,
    `${env.clientUrl}/payment/cancelled?gateway=sslcommerz&order_id=${encodeURIComponent(orderId)}`
  );
}

router.post("/sslcommerz/cancel", handleSslCommerzCancel);
router.get("/sslcommerz/cancel", handleSslCommerzCancel);

// SSLCommerz IPN (Server-to-Server notification)
router.post(
  "/sslcommerz/ipn",
  asyncHandler(async (req, res) => {
    const payload = (req.body || {}) as Record<string, any>;
    const orderId = String(payload.value_a || "");
    const valId = String(payload.val_id || "");
    const status = String(payload.status || "").toUpperCase();

    if (!orderId || !isSslCommerzConfigured()) {
      return res.status(400).json({ received: false });
    }

    if (status === "FAILED") {
      await markOrderStatus(orderId, "failed");
      return res.json({ received: true });
    }
    if (status === "CANCELLED") {
      await markOrderStatus(orderId, "cancelled");
      return res.json({ received: true });
    }

    if (valId && (status === "VALID" || status === "VALIDATED")) {
      const validation = await validateSslCommerzTransaction(valId);
      if (validation.status === "VALID" || validation.status === "VALIDATED") {
        await finalizeOrderAtomic(orderId, validation.tran_id || valId, {
          mode: env.sslcommerzIsLive ? "live" : "sandbox",
          paymentStatus: validation.status,
          currency: validation.currency || env.sslcommerzCurrency,
          amountTotal: Number(validation.amount) || 0,
          verifiedVia: "sslcommerz_ipn",
          valId,
          bankTranId: validation.bank_tran_id,
          cardType: validation.card_type,
        });
      }
    }

    res.json({ received: true });
  })
);

// Authenticated client check for SSLCommerz order status on /payment/success
router.get(
  "/sslcommerz/verify",
  verifyToken,
  asyncHandler(async (req, res) => {
    const orderId = String(req.query.orderId || "").trim();
    if (!orderId) throw new AppError("Order ID is required.", 400);

    const order = await collections.orders().findOne({ orderId });
    if (!order) throw new AppError("Order not found.", 404);
    if (order.buyerId !== req.user!.id && req.user!.role !== "admin") {
      throw new AppError("Unauthorized to view this order.", 403);
    }

    if (order.paymentStatus === "paid") {
      return res.json({
        success: true,
        status: "paid",
        message: "SSLCommerz payment verified! Your digital assets are ready to download.",
        data: order,
      });
    }

    return res.json({
      success: false,
      status: order.paymentStatus,
      message:
        order.paymentStatus === "pending"
          ? "Payment is awaiting verification from SSLCommerz."
          : `Payment status: ${order.paymentStatus}.`,
    });
  })
);

// ================= STRIPE INTEGRATION =================

// Create Stripe Checkout Session (backend calculates prices, discount, commission!)
router.post(
  "/stripe/create-session",
  verifyToken,
  asyncHandler(async (req, res) => {
    const parsed = createSessionSchema.parse(req.body);
    const { items, subtotal, discount, appliedCoupon, finalAmount } =
      await buildVerifiedOrder(req.user!.id, parsed.productIds, parsed.couponCode);

    const orderId = generateOrderId();
    const now = new Date();
    const stripe = getStripe();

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
      success_url: `${env.clientUrl}/payment/success?gateway=stripe&session_id={CHECKOUT_SESSION_ID}&order_id=${encodeURIComponent(orderId)}`,
      cancel_url: `${env.clientUrl}/payment/cancelled?gateway=stripe&order_id=${encodeURIComponent(orderId)}`,
      metadata: {
        orderId,
        buyerId: req.user!.id,
        couponCode: appliedCoupon || "",
      },
    });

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
      const txId =
        typeof session.payment_intent === "string" ? session.payment_intent : session.id;
      const finalized = await finalizeOrderAtomic(
        orderId,
        txId,
        {
          mode: session.mode,
          paymentStatus: session.payment_status,
          currency: session.currency?.toUpperCase() || "USD",
          amountTotal: session.amount_total ? session.amount_total / 100 : order.finalAmount,
          verifiedVia: "stripe_session_retrieve",
        },
        { stripeSessionId: session.id },
        {
          stripeSessionId: session.id,
          paymentIntentId:
            typeof session.payment_intent === "string" ? session.payment_intent : undefined,
        }
      );
      return res.json({
        success: true,
        status: "paid",
        message: "Payment verified! Your digital assets are ready to download.",
        data: finalized,
      });
    }

    if (session.status === "expired") {
      await markOrderStatus(orderId, "failed");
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
      await markOrderStatus(orderId, "cancelled");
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
        const txId =
          typeof session.payment_intent === "string" ? session.payment_intent : session.id;
        await finalizeOrderAtomic(
          orderId,
          txId,
          {
            mode: session.mode,
            paymentStatus: session.payment_status,
            currency: session.currency?.toUpperCase() || "USD",
            amountTotal: session.amount_total ? session.amount_total / 100 : 0,
            verifiedVia: "stripe_webhook",
          },
          { stripeSessionId: session.id },
          {
            stripeSessionId: session.id,
            paymentIntentId:
              typeof session.payment_intent === "string" ? session.payment_intent : undefined,
          }
        );
      }
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      if (orderId) {
        await markOrderStatus(orderId, "failed");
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
