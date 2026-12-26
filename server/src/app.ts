import express from "express";
import cors from "cors";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { connectDB, getClient } from "./config/db.js";
import { ensureIndexes } from "./config/indexes.js";
import { initAuth, getAuth } from "./config/auth.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import categoriesRoutes from "./modules/categories/categories.routes.js";
import productsRoutes from "./modules/products/products.routes.js";
import downloadsRoutes from "./modules/downloads/downloads.routes.js";
import reviewsRoutes from "./modules/reviews/reviews.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import ordersRoutes from "./modules/orders/orders.routes.js";
import paymentsRoutes, { handleStripeWebhook } from "./modules/payments/payments.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";
import oauthRoutes from "./modules/auth/oauth.routes.js";

const app = express();
let readyPromise: Promise<void> | null = null;

export async function ensureServerReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const db = await connectDB();
      await ensureIndexes(db);
      initAuth(db, getClient());
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "unsafe-none" },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      const isAllowed =
        env.allowedOrigins.includes(normalized) ||
        env.allowedOrigins.includes("*") ||
        (normalized.endsWith(".vercel.app") && normalized.includes("pixelmart"));
      if (isAllowed) return callback(null, true);
      return callback(null, env.allowedOrigins.includes(normalized));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

// Health & root status endpoints (always available before DB middleware)
app.get("/", (_req, res) => {
  res.json({
    success: true,
    name: "PixelMart API",
    version: "1.0.0",
    status: "operational",
    dbConfigured: Boolean(env.mongodbUri),
    stripeConfigured: Boolean(env.stripeSecretKey),
    aiConfigured: Boolean(env.geminiApiKey || env.openaiApiKey),
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    environment: env.nodeEnv,
    dbConfigured: Boolean(env.mongodbUri),
    googleAuthConfigured: Boolean(env.googleClientId && env.googleClientSecret),
    timestamp: new Date().toISOString(),
  });
});

// Ensure DB + Better Auth initialized for every incoming API request
app.use(async (_req, _res, next) => {
  try {
    await ensureServerReady();
    next();
  } catch (err) {
    next(err);
  }
});

// Stripe webhook MUST receive raw body BEFORE express.json()
app.post(
  "/api/v1/payments/stripe/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

// Better Auth handler MUST be mounted BEFORE express.json()
app.all("/api/auth/*", (req, res) => {
  const auth = getAuth();
  return toNodeHandler(auth)(req, res);
});

// JSON body parser for all other API routes (12mb limit supports small base64 asset metadata if needed)
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));

// Mount versioned modular API routes
app.use("/api/v1/auth", oauthRoutes);
app.use("/api/v1/categories", categoriesRoutes);
app.use("/api/v1/products", productsRoutes);
app.use("/api/v1/downloads", downloadsRoutes);
app.use("/api/v1/reviews", reviewsRoutes);
app.use("/api/v1/users", usersRoutes);
app.use("/api/v1/orders", ordersRoutes);
app.use("/api/v1/payments", paymentsRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
app.use("/api/v1/ai", aiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
