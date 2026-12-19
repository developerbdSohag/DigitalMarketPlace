# PixelMart — Digital Product Marketplace

A curated, recruiter-ready multi-vendor digital product marketplace where independent creators publish and sell website templates, UI kits, source-code starters, illustrations, pitch decks, and e-books — and buyers discover, purchase via Stripe, and securely download licensed packages.

## Live Deployments

- **Live Frontend (Client):** https://pixelmart-client-one.vercel.app
- **Live Backend API (Server):** https://pixelmart-server-delta.vercel.app
- **GitHub Repository:** https://github.com/developerbdSohag/DigitalMarketPlace

## Repository Structure

```text
DigitalMarketPlace/
├── client/   # Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Recharts (20+ commits)
└── server/   # Express.js, TypeScript, MongoDB, Better Auth (JWT + Adapter), Stripe, AI API (12+ commits)
```

## Key Features

- **Editorial UI & Motion:** Warm-alabaster canvas (`#FAFAF8`), deep obsidian ink (`#0F172A`), International Cobalt accent (`#1D4ED8`), uniform `16:10` card aspect ratios, equal-height grids, Framer Motion transitions, and rebranded X icon.
- **Public Pages:** Home (Hero + Bento asset showcase, Search, 6 Featured products, Trending, Featured Creators, Why Choose PixelMart, Customer Reviews, Recently Added, How It Works + Seller CTA), Explore Products, Product Details, Public Creator Profiles, Become a Seller, About, Contact, Login, Register, Privacy Policy, Terms & Conditions, and Compare.
- **Authentication & RBAC:** Better Auth + MongoDB Adapter + EdDSA JWT (`jose` verification on Express), Google OAuth ready, Buyer default role, blocked-user server enforcement, and reload-safe dashboard session guards.
- **Role-Based Dashboards:**
  - **Buyer (`/dashboard/buyer`):** Overview + spending chart, My Purchases (with private download & update badges), My Reviews CRUD, Wishlist, Profile.
  - **Seller (`/dashboard/seller`):** Overview + earnings charts, My Products (rejection reasons, archive/delete, push updates), Add Product (private file upload), Sales Ledger, Earnings (10% commission / 90% net), Reviews (filterable read-only), Profile & Verification badge request.
  - **Admin (`/dashboard/admin`):** Overview + 3 MongoDB aggregation charts, User Management (role change, block/unblock, last-admin protection), Seller Applications & Verification, Product Moderation (required rejection reason), Orders, Payments Auditing, Review Moderation, Coupons Manager.
- **Stripe Checkout & Verification:** Backend-initiated sessions, coupon validation, idempotent verification, and webhook handler.
- **AI Product Finder:** Backend `POST /api/v1/ai/recommendations` powered by Gemini / OpenAI env keys with graceful catalog fallback.
- **Optional Differentiators (All 5):** Wishlist, Product Comparison (up to 3 items), Coupons & Discounts, Seller Verification Badges, and Product Update Notifications.

## Tech Stack & Main Packages

- **Client (`client/`):** `next`, `react`, `typescript`, `tailwindcss`, `better-auth`, `framer-motion`, `recharts`, `lucide-react`, `sonner`, `sweetalert2`
- **Server (`server/`):** `express`, `typescript`, `mongodb`, `better-auth`, `jose`, `stripe`, `zod`, `multer`, `helmet`, `cors`, `dotenv`

## Local Setup

### 1. Server (`server/`)
```bash
cd server
cp .env.example .env   # Fill in MONGODB_URI, BETTER_AUTH_SECRET, STRIPE_SECRET_KEY, etc.
npm install
npm run seed           # Seeds admin, sellers, buyers, categories, 16 products, orders, reviews & coupons
npm run dev
```

### 2. Client (`client/`)
```bash
cd client
cp .env.example .env.local   # Set NEXT_PUBLIC_API_URL=http://localhost:5000
npm install
npm run dev
```

## Demo Accounts (after running `npm run seed`)

- **Admin:** `admin@pixelmart.dev` / `Admin@12345` *(override via `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD`)*
- **Seller:** `aria@ateliergrid.dev` / `Password123!`
- **Buyer:** `buyer@pixelmart.dev` / `Password123!`
- **Active Coupons:** `WELCOME15` (15% off $20+), `CREATOR20` ($20 off $60+)

See [client/README.md](./client/README.md) and [server/README.md](./server/README.md) for full details including **Better Auth JWT verification architecture**.
