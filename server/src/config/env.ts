import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (raw?: string): string[] => {
  const defaults = ["http://localhost:3000"];
  if (!raw) return defaults;
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((o) => o.trim().replace(/\/+$/, ""))
        .filter(Boolean)
    )
  );
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  clientUrl: (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, ""),
  allowedOrigins: parseOrigins(
    process.env.ALLOWED_ORIGINS || process.env.CLIENT_URL || "http://localhost:3000"
  ),
  mongodbUri: process.env.MONGODB_URI || "",
  mongodbDbName: process.env.MONGODB_DB_NAME || "pixelmart",
  betterAuthSecret:
    process.env.BETTER_AUTH_SECRET || "pixelmart-dev-secret-change-me-in-production-32chars",
  betterAuthUrl: (process.env.BETTER_AUTH_URL || `http://localhost:${process.env.PORT || 5000}`).replace(
    /\/+$/,
    ""
  ),
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  sslcommerzStoreId: process.env.SSLCOMMERZ_STORE_ID || "",
  sslcommerzStorePasswd: process.env.SSLCOMMERZ_STORE_PASSWD || "",
  sslcommerzIsLive: process.env.SSLCOMMERZ_IS_LIVE === "true",
  sslcommerzCurrency: (process.env.SSLCOMMERZ_CURRENCY || "BDT").toUpperCase(),
  usdToBdtRate: Number(process.env.SSLCOMMERZ_USD_TO_BDT_RATE) || 120,
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || "admin@pixelmart.dev",
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || "Admin@12345",
};
