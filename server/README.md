# PixelMart — Server API

Multi-vendor digital product marketplace backend built with **Express.js**, **TypeScript**, **MongoDB**, **Better Auth (MongoDB Adapter + JWT/Bearer plugins)**, **Stripe**, and **Generative AI Recommendations**.

- **Live API URL:** `https://pixelmart-server-delta.vercel.app`
- **Live Client URL:** `https://pixelmart-client-one.vercel.app`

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

## Challenge 4 — How Better Auth Is Verified by the Express Backend

PixelMart hosts **Better Auth** directly inside Express (`app.all("/api/auth/*", toNodeHandler(auth))` mounted before `express.json()`) with the MongoDB Adapter plus `bearer()` and `jwt()` (EdDSA/Ed25519) plugins.

### Verification Flow (`src/middlewares/auth.ts`)

1. **Client signs in / registers** via Better Auth (`/api/auth/sign-in/email`, `/api/auth/sign-up/email`, or Google OAuth).
2. **Client obtains a 3-part signed EdDSA JWT** from `GET /api/auth/token` and attaches `Authorization: Bearer <jwt>` (plus `credentials: "include"` cookie fallback) to every protected API call.
3. **`verifyToken` Express middleware:**
   - First verifies the JWT signature and expiration locally using `jose.jwtVerify()` against Better Auth's public keys stored in MongoDB's `jwks` collection (`createLocalJWKSet`).
   - If no JWT is present (or an opaque session bearer/cookie is sent), falls back to `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`.
   - Always re-hydrates `id`, `email`, `role`, and `status` directly from MongoDB (`user` collection) — **never trusts client-provided user IDs or roles**.
   - Immediately rejects suspended accounts (`status === "blocked"`) with `403 ACCOUNT_BLOCKED`.
4. **Reusable Role & Ownership Guards:**
   - `verifyAdmin` — allows `admin` only (`403 FORBIDDEN` otherwise).
   - `verifySeller` — allows `seller` or `admin`.
   - `verifySellerOnly` — strictly enforces `seller` role for Creator Studio routes.
   - `verifyBuyer` — allows authenticated buyers (and elevated roles).
   - Route handlers verify resource ownership (e.g., `existing.sellerId === req.user.id`, `order.buyerId === req.user.id`, `review.buyerId === req.user.id`).

| Condition | HTTP Status | Error Code |
| :--- | :---: | :--- |
| Missing token / cookie | `401` | `UNAUTHORIZED` |
| Malformed / tampered JWT | `401` | `INVALID_TOKEN` |
| Expired JWT | `401` | `TOKEN_EXPIRED` |
| Blocked user account | `403` | `ACCOUNT_BLOCKED` |
| Wrong role / non-owner | `403` | `FORBIDDEN` |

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
