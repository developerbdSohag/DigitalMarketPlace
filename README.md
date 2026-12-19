# PixelMart — Digital Product Marketplace (Client)

Editorial, recruiter-ready multi-vendor digital product marketplace built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Recharts**, and **Better Auth**.

- **Live Site URL:** `https://your-pixelmart-client.vercel.app` (update after Vercel deploy)
- **Server API URL:** `https://your-pixelmart-server.vercel.app` (update after Vercel deploy)

## Purpose

PixelMart enables independent designers, engineers, and studios to publish and sell templates, UI kits, source code starters, illustrations, pitch decks, and e-books — while buyers discover assets via backend-powered filtering or an AI Finder drawer, check out securely via Stripe, and download licensed private packages.

## Key Features

- **Distinctive Editorial UI:** Warm-alabaster canvas (`#FAFAF8`), deep obsidian ink (`#0F172A`), International Cobalt accent (`#1D4ED8`), crisp hairline borders, uniform 16:10 card aspect ratios, equal-height product grids, and the rebranded X logo.
- **Public Marketplace:** Home (Hero + Bento asset showcase, Search, 6 Featured products, Trending, Featured Creators, Why Choose PixelMart, Customer Reviews, Recently Added, How It Works + Seller CTA), Explore Products (URL-synced search, category, price, rating, file type, sorting, backend pagination), Product Details (gallery, reviews CRUD, Add to Cart/Buy Now), Public Creator Profiles, About, Contact, Privacy Policy, Terms & Conditions.
- **Authentication & RBAC:** Better Auth email/password + optional Google OAuth, password strength rules, Buyer default role, reload-safe session hydration (never redirects logged-in users to Login on reload!).
- **Role-Based Dashboards:**
  - **Buyer (`/dashboard/buyer`):** Overview + spending chart, My Purchases (with download button & update notifications), My Reviews CRUD, Wishlist, Profile.
  - **Seller (`/dashboard/seller`):** Overview + earnings charts, My Products (rejection reasons, archive/delete, push updates), Add Product (private file upload), Sales Ledger, Earnings (10%/90% split), Reviews (read-only filterable), Profile + Verified Badge request.
  - **Admin (`/dashboard/admin`):** Overview + 3 Recharts aggregations, User Management (role change, block/unblock, last-admin guard), Seller Applications & Verification, Product Moderation (required rejection reason), Orders, Payments Auditing, Review Moderation, Coupons Manager.
- **AI Product Finder:** Slide-over assistant querying `POST /api/v1/ai/recommendations` with loading skeletons, prompt chips, and graceful error handling.
- **Optional Differentiators Implemented:** Wishlist, Product Comparison (up to 3 items side by side), Coupons & Discounts, Seller Verification Badges, and Product Update Notifications.

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_IMGBB_API_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
```

## Scripts

```bash
npm install
npm run dev       # Development server
npm run build     # Production build
npm run start     # Start production server
npm run typecheck # TypeScript check
```

## Main NPM Packages Used

- `next`, `react`, `react-dom`, `typescript`
- `tailwindcss`, `@tailwindcss/postcss`, `clsx`, `tailwind-merge`
- `better-auth`
- `framer-motion`
- `lucide-react`
- `recharts`
- `sonner`, `sweetalert2`
