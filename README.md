# PixelMart — Server API

Multi-vendor digital product marketplace backend built with **Express.js**, **TypeScript**, **MongoDB**, **Better Auth (MongoDB Adapter + JWT/Bearer plugins)**, **Stripe**, and **Generative AI Recommendations**.

- **Live API URL:** `https://your-pixelmart-server.vercel.app` (update after Vercel deploy)
- **Live Client URL:** `https://your-pixelmart-client.vercel.app` (update after Vercel deploy)

## Key Features

- **Modular Express + TypeScript Architecture:** `categories`, `products`, `downloads`, `reviews`, `users`, `orders`, `payments`, `analytics`, `ai`.
- **Six-Collection Marketplace Schema:** `user`, `categories` (also holds embedded `__system_coupons__`), `products`, `orders`, `payments`, `reviews` — alongside Better Auth's `session`, `account`, `verification`, and `jwks` collections.
- **Challenge 1 — Backend Search, Filtering & Sorting:** Combined regex/text search, category, min/max price, rating, file type, sorting (`price_asc`, `price_desc`, `newest`, `popular`, `rating`).
- **Challenge 2 — Pagination:** MongoDB `$facet` pagination returning `total`, `page`, `pageSize`, `totalPages`, `hasNext`, `hasPrev`.
- **Challenge 3 — MongoDB Aggregation & Indexes:** Dynamic Buyer, Seller, and Admin dashboard metrics computed strictly via MongoDB Aggregation Pipelines, backed by compound, text, and unique indexes (`src/config/indexes.ts`).
- **Challenge 4 — JWT Verification & RBAC Middleware:**
  - Better Auth issues both HTTP-only session cookies and signed EdDSA JWTs (`jwt()` + `bearer()` plugins).
  - Express `verifyToken` middleware verifies incoming `Authorization: Bearer <jwt>` against Better Auth's local MongoDB `jwks` collection using `jose`, with fallback to `auth.api.getSession()`.
  - Every request hydrates authoritative `role` and `status` directly from MongoDB (never trusting client claims) and immediately blocks suspended accounts (`403 ACCOUNT_BLOCKED`).
  - Reusable role guards: `verifyAdmin`, `verifySeller`, `verifySellerOnly`, `verifyBuyer`.
- **Private Digital Asset Storage & Authorized Downloads:** Private storage keys and file payloads are stripped from public responses and streamed strictly after verifying paid purchase ownership (or Seller owner / Admin).
- **Stripe Checkout & Verification:** Server-calculated prices, coupon validation, 10% platform commission / 90% seller net earnings split, idempotent session verification, and signed webhook handler.
- **AI-Powered Product Recommendations:** `POST /api/v1/ai/recommendations` integrates Gemini (or OpenAI) via backend environment variables with graceful error handling and catalog fallback.

## Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

- `MONGODB_URI`, `MONGODB_DB_NAME`
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `CLIENT_URL`, `ALLOWED_ORIGINS`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (optional)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `GEMINI_API_KEY`, `GEMINI_MODEL`, `OPENAI_API_KEY` (optional)

## Scripts

```bash
npm install
npm run dev      # Local development with tsx watch
npm run seed     # Seed demo users, categories, products, orders, reviews & coupons
npm run build    # TypeScript compilation
npm run start    # Run compiled production server
```

## Main NPM Packages Used

- `express`, `cors`, `helmet`, `dotenv`, `zod`, `multer`
- `mongodb`, `better-auth`, `jose`
- `stripe`
- `typescript`, `tsx`
