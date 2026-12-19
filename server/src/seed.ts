import { connectDB, closeDB, collections, getClient } from "./config/db.js";
import { ensureIndexes } from "./config/indexes.js";
import { initAuth } from "./config/auth.js";
import { env } from "./config/env.js";
import { generateStorageKey, roundMoney } from "./utils/helpers.js";
import type { OrderItem } from "./types/index.js";

function monthsAgo(months: number, dayOffset = 5): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  d.setDate(Math.min(dayOffset, 26));
  return d;
}

async function ensureAuthUser(
  auth: ReturnType<typeof initAuth>,
  input: {
    name: string;
    email: string;
    password: string;
    role: "admin" | "seller" | "buyer";
    image: string;
    bio: string;
    phone?: string;
    location?: string;
    website?: string;
    storeName?: string;
    storeDescription?: string;
    sellerVerified?: boolean;
    sellerApplication?: any;
    sellerVerification?: any;
    createdAt: Date;
  }
) {
  const users = collections.users();
  let existing = await users.findOne({ email: input.email.toLowerCase() });
  if (!existing) {
    try {
      await auth.api.signUpEmail({
        body: {
          name: input.name,
          email: input.email.toLowerCase(),
          password: input.password,
          image: input.image,
          photoURL: input.image,
        } as any,
      });
    } catch (err) {
      console.warn(`Note creating ${input.email}:`, (err as Error).message);
    }
    existing = await users.findOne({ email: input.email.toLowerCase() });
  }

  if (existing) {
    await users.updateOne(
      { _id: existing._id },
      {
        $set: {
          name: input.name,
          image: input.image,
          photoURL: input.image,
          role: input.role,
          status: "active",
          bio: input.bio,
          phone: input.phone || "",
          location: input.location || "",
          website: input.website || "",
          storeName: input.storeName || undefined,
          storeDescription: input.storeDescription || undefined,
          sellerVerified: Boolean(input.sellerVerified),
          sellerApplication: input.sellerApplication || null,
          sellerVerification: input.sellerVerification || null,
          createdAt: input.createdAt,
          updatedAt: new Date(),
        },
      }
    );
    existing = await users.findOne({ _id: existing._id });
  }

  if (!existing) throw new Error(`Failed to seed user ${input.email}`);
  return {
    id: (existing as any).id || existing._id.toString(),
    ...existing,
  };
}

async function seed() {
  console.log("🌱 Seeding PixelMart database...");
  const db = await connectDB();
  await ensureIndexes(db);
  const auth = initAuth(db, getClient());

  // 1. Categories + Embedded Coupons System Config (maintains exact 6-collection schema)
  const categoriesData = [
    { name: "Website Templates", slug: "website-templates", description: "Production Next.js, Framer, and HTML templates for SaaS, agencies, and portfolios.", icon: "Globe" },
    { name: "UI Kits", slug: "ui-kits", description: "Scalable Figma & Sketch design systems with tokens, variables, and auto-layout.", icon: "LayoutGrid" },
    { name: "Source Code", slug: "source-code", description: "Full-stack boilerplates, component libraries, and starter kits built with TypeScript.", icon: "Code2" },
    { name: "Graphics & Icons", slug: "graphics-icons", description: "Crisp vector icon sets, editorial textures, mockups, and brand marks.", icon: "Shapes" },
    { name: "Illustrations", slug: "illustrations", description: "Custom SVG and PNG illustration packs crafted for modern digital products.", icon: "Palette" },
    { name: "E-Books", slug: "e-books", description: "In-depth handbooks on engineering, product design, typography, and growth.", icon: "BookOpen" },
    { name: "Presentation Templates", slug: "presentation-templates", description: "Investor pitch decks, keynote systems, and brand strategy slides.", icon: "Presentation" },
    { name: "Fonts & 3D", slug: "fonts-3d", description: "Independent display typefaces and studio-lit 3D render collections.", icon: "Box" },
  ];

  const cats = collections.categories();
  for (const cat of categoriesData) {
    await cats.updateOne(
      { slug: cat.slug },
      {
        $set: { ...cat, isActive: true, isSystem: false, updatedAt: new Date() },
        $setOnInsert: { createdAt: monthsAgo(7, 1) },
      },
      { upsert: true }
    );
  }

  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  await cats.updateOne(
    { slug: "__system_coupons__" },
    {
      $set: {
        name: "System Coupons Config",
        slug: "__system_coupons__",
        description: "Embedded coupon codes for checkout discounts.",
        isActive: false,
        isSystem: true,
        coupons: [
          {
            code: "WELCOME15",
            type: "percentage",
            value: 15,
            minSpend: 20,
            maxDiscount: 30,
            usageLimit: 500,
            usedCount: 0,
            usedBy: [],
            expiresAt: nextYear,
            isActive: true,
            description: "15% off your first digital asset order over $20.",
            createdAt: monthsAgo(2, 1),
          },
          {
            code: "CREATOR20",
            type: "fixed",
            value: 20,
            minSpend: 60,
            usageLimit: 200,
            usedCount: 0,
            usedBy: [],
            expiresAt: nextYear,
            isActive: true,
            description: "$20 instant savings on bundles above $60.",
            createdAt: monthsAgo(1, 10),
          },
        ],
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: monthsAgo(6, 1) },
    },
    { upsert: true }
  );

  // 2. Users (1 Admin, 3 Verified Sellers, 3 Buyers)
  const admin = await ensureAuthUser(auth, {
    name: "PixelMart Admin",
    email: env.seedAdminEmail,
    password: env.seedAdminPassword,
    role: "admin",
    image: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80",
    bio: "Marketplace operations and creator quality review lead at PixelMart.",
    location: "Dhaka, Bangladesh",
    createdAt: monthsAgo(6, 1),
  });

  const seller1 = await ensureAuthUser(auth, {
    name: "Aria Chen",
    email: "aria@ateliergrid.dev",
    password: "Password123!",
    role: "seller",
    storeName: "Atelier Grid",
    storeDescription: "Independent design studio crafting Swiss-grid UI kits, Figma token systems, and editorial SaaS templates.",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80",
    bio: "Product designer focused on calm, accessible interfaces and scalable Figma component architecture.",
    location: "Singapore",
    website: "https://ateliergrid.example.com",
    sellerVerified: true,
    sellerVerification: {
      status: "verified",
      businessName: "Atelier Grid Studio",
      portfolioUrl: "https://ateliergrid.example.com",
      notes: "Lead designer with 8+ years shipping SaaS systems.",
      submittedAt: monthsAgo(5, 3),
      reviewedAt: monthsAgo(5, 4),
      reviewedBy: admin.id,
    },
    createdAt: monthsAgo(5, 2),
  });

  const seller2 = await ensureAuthUser(auth, {
    name: "Marcus Vance",
    email: "marcus@monolithcode.dev",
    password: "Password123!",
    role: "seller",
    storeName: "Monolith Code",
    storeDescription: "Production-grade Next.js, TypeScript, and full-stack developer starter kits engineered for fast launches.",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    bio: "Staff frontend engineer sharing battle-tested templates, dashboards, and architecture playbooks.",
    location: "Berlin, Germany",
    website: "https://monolithcode.example.com",
    sellerVerified: true,
    sellerVerification: {
      status: "verified",
      businessName: "Monolith Code GmbH",
      portfolioUrl: "https://monolithcode.example.com",
      notes: "Open-source maintainer and technical author.",
      submittedAt: monthsAgo(5, 8),
      reviewedAt: monthsAgo(5, 10),
      reviewedBy: admin.id,
    },
    createdAt: monthsAgo(5, 6),
  });

  const seller3 = await ensureAuthUser(auth, {
    name: "Nadia Rahman",
    email: "nadia@inkandform.studio",
    password: "Password123!",
    role: "seller",
    storeName: "Ink & Form",
    storeDescription: "Editorial illustration packs, investor pitch decks, and tactile 3D objects for creative founders.",
    image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80",
    bio: "Visual storyteller and art director designing memorable brand systems and launch decks.",
    location: "Toronto, Canada",
    website: "https://inkandform.example.com",
    sellerVerified: true,
    sellerVerification: {
      status: "verified",
      businessName: "Ink & Form Creative",
      portfolioUrl: "https://inkandform.example.com",
      notes: "Art director featured in several international design annuals.",
      submittedAt: monthsAgo(4, 2),
      reviewedAt: monthsAgo(4, 3),
      reviewedBy: admin.id,
    },
    createdAt: monthsAgo(4, 1),
  });

  const buyer1 = await ensureAuthUser(auth, {
    name: "Daniel Brooks",
    email: "buyer@pixelmart.dev",
    password: "Password123!",
    role: "buyer",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    bio: "Startup founder building developer tools and looking for polished design resources.",
    phone: "+1-415-555-0192",
    location: "Austin, USA",
    createdAt: monthsAgo(4, 12),
  });

  const buyer2 = await ensureAuthUser(auth, {
    name: "Sophia Lindqvist",
    email: "sophia@northstar.io",
    password: "Password123!",
    role: "buyer",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
    bio: "Creative lead at an independent product consultancy.",
    location: "Stockholm, Sweden",
    sellerApplication: {
      storeName: "Northstar Type & Layout",
      storeDescription: "Minimalist Scandinavian editorial slide decks, typography guides, and grid-based Figma templates for design teams.",
      portfolioUrl: "https://northstar.example.com",
      specialty: "Presentation Templates & Typography",
      country: "Sweden",
      status: "pending",
      submittedAt: monthsAgo(0, 2),
    },
    createdAt: monthsAgo(3, 5),
  });

  const buyer3 = await ensureAuthUser(auth, {
    name: "Tariq Ahmed",
    email: "tariq@cloudcraft.dev",
    password: "Password123!",
    role: "buyer",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80",
    bio: "Full-stack engineer shipping micro-SaaS applications.",
    location: "London, UK",
    createdAt: monthsAgo(2, 14),
  });

  // 3. Products (12 Approved, 2 Pending, 1 Rejected, 1 Archived)
  const productSeeds = [
    {
      name: "Meridian SaaS Next.js Kit",
      slug: "meridian-saas-nextjs-kit",
      category: "website-templates",
      categoryName: "Website Templates",
      shortDescription: "Minimalist Next.js App Router marketing & docs template crafted for B2B developer tools.",
      fullDescription: "Meridian is a thoughtfully structured Next.js 15 & Tailwind CSS template built for modern SaaS founders. Includes 18 responsive sections, pricing toggle, interactive changelog, MDX documentation layout, light/dark tokens, SEO metadata helpers, and clean TypeScript components.",
      thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=85",
        "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85",
      ],
      price: 59,
      discountPrice: 44,
      tags: ["nextjs", "saas", "tailwind", "typescript", "landing-page"],
      fileType: "ZIP",
      fileSize: "18.4 MB",
      software: "Next.js 15 / VS Code",
      seller: seller2,
      status: "approved" as const,
      version: "2.1.0",
      createdAt: monthsAgo(5, 10),
    },
    {
      name: "Atlas Design System 4.0",
      slug: "atlas-design-system-4",
      category: "ui-kits",
      categoryName: "UI Kits",
      shortDescription: "1,400+ accessible Figma components with variable tokens, auto-layout, and WCAG AA contrast.",
      fullDescription: "Atlas Design System gives product teams a rock-solid foundation in Figma. Featuring semantic color tokens, responsive auto-layout grids, 90+ data table & dashboard patterns, form states, modals, command palettes, and complete component documentation.",
      thumbnail: "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=1200&q=85",
        "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85",
      ],
      price: 79,
      discountPrice: 59,
      tags: ["figma", "ui-kit", "design-system", "tokens", "dashboard"],
      fileType: "FIG",
      fileSize: "42.6 MB",
      software: "Figma",
      seller: seller1,
      status: "approved" as const,
      version: "4.0.2",
      createdAt: monthsAgo(4, 18),
    },
    {
      name: "Pulse Commerce Full-Stack Starter",
      slug: "pulse-commerce-fullstack-starter",
      category: "source-code",
      categoryName: "Source Code",
      shortDescription: "TypeScript e-commerce monorepo with Stripe Checkout, auth, webhooks, and admin analytics.",
      fullDescription: "Skip weeks of boilerplate with Pulse Commerce. Ships with clean modular Express APIs, MongoDB indexing patterns, Stripe webhook idempotency, role-based access control, email-ready order receipts, and a responsive Next.js storefront.",
      thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=85",
      ],
      price: 89,
      discountPrice: null,
      tags: ["typescript", "express", "mongodb", "stripe", "ecommerce"],
      fileType: "ZIP",
      fileSize: "24.1 MB",
      software: "Node.js / TypeScript",
      seller: seller2,
      status: "approved" as const,
      version: "1.4.0",
      createdAt: monthsAgo(4, 8),
    },
    {
      name: "Nordic Series A Pitch Deck",
      slug: "nordic-series-a-pitch-deck",
      category: "presentation-templates",
      categoryName: "Presentation Templates",
      shortDescription: "64 crisp investor slides built with editorial grids, editable charts, and financial tables.",
      fullDescription: "Designed for founders raising Seed to Series B. Includes narrative flow templates, cohort retention charts, market sizing slides, team bios, roadmap layouts, and product mockup frames in both Figma and PowerPoint formats.",
      thumbnail: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&q=85",
      ],
      price: 39,
      discountPrice: 29,
      tags: ["pitch-deck", "keynote", "powerpoint", "startup", "slides"],
      fileType: "PPTX",
      fileSize: "31.2 MB",
      software: "PowerPoint / Keynote",
      seller: seller3,
      status: "approved" as const,
      version: "1.2.0",
      createdAt: monthsAgo(3, 21),
    },
    {
      name: "Kinetic Line Icon Library",
      slug: "kinetic-line-icon-library",
      category: "graphics-icons",
      categoryName: "Graphics & Icons",
      shortDescription: "2,200 precision-aligned vector icons across 18 categories in SVG, React, and Figma.",
      fullDescription: "Drawn on a strict 24px optical grid with consistent 1.75px stroke weight. Exported cleanly as optimized SVG sprites, tree-shakeable React components, and searchable Figma variants.",
      thumbnail: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=85",
      ],
      price: 29,
      discountPrice: null,
      tags: ["icons", "svg", "vector", "react", "ui"],
      fileType: "SVG",
      fileSize: "12.8 MB",
      software: "Figma / Illustrator",
      seller: seller1,
      status: "approved" as const,
      version: "3.0.0",
      createdAt: monthsAgo(3, 12),
    },
    {
      name: "Editorial Tech Illustrations",
      slug: "editorial-tech-illustrations",
      category: "illustrations",
      categoryName: "Illustrations",
      shortDescription: "48 hand-crafted vector scenes for onboarding, empty states, and product marketing pages.",
      fullDescription: "Move past generic flat art with crisp geometric ink-and-accent scenes tailored for fintech, AI, productivity, and developer tools. Easy global palette swap in Figma & Illustrator.",
      thumbnail: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=1200&q=85",
      ],
      price: 45,
      discountPrice: 34,
      tags: ["illustrations", "onboarding", "svg", "editorial", "marketing"],
      fileType: "AI",
      fileSize: "64.5 MB",
      software: "Adobe Illustrator / Figma",
      seller: seller3,
      status: "approved" as const,
      version: "1.1.0",
      createdAt: monthsAgo(3, 4),
    },
    {
      name: "Practical Design Engineering Handbook",
      slug: "practical-design-engineering-handbook",
      category: "e-books",
      categoryName: "E-Books",
      shortDescription: "210-page illustrated guide to spacing systems, micro-interactions, typography, and motion.",
      fullDescription: "A concise field manual bridging visual design and production frontend code. Covers optical alignment, fluid type scales, accessible color contrast, CSS architecture, and Framer Motion choreography.",
      thumbnail: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=1200&q=85",
      ],
      price: 28,
      discountPrice: 19,
      tags: ["ebook", "design-engineering", "typography", "css", "pdf"],
      fileType: "PDF",
      fileSize: "19.7 MB",
      software: "PDF / Any Reader",
      seller: seller1,
      status: "approved" as const,
      version: "2.0.0",
      createdAt: monthsAgo(2, 19),
    },
    {
      name: "Glass & Stone 3D Render Pack",
      slug: "glass-stone-3d-render-pack",
      category: "fonts-3d",
      categoryName: "Fonts & 3D",
      shortDescription: "36 studio-lit architectural 3D shapes with transparent PNGs and editable Blender scenes.",
      fullDescription: "Tactile minimalist 3D primitives crafted for hero banners, case study covers, and product launch graphics. Includes 4K transparent PNG renders and source `.blend` lighting rigs.",
      thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1200&q=85",
      ],
      price: 49,
      discountPrice: null,
      tags: ["3d", "blender", "renders", "abstract", "png"],
      fileType: "BLEND",
      fileSize: "148.0 MB",
      software: "Blender 4.x",
      seller: seller3,
      status: "approved" as const,
      version: "1.0.0",
      createdAt: monthsAgo(2, 9),
    },
    {
      name: "Chronicle Agency Portfolio Template",
      slug: "chronicle-agency-portfolio-template",
      category: "website-templates",
      categoryName: "Website Templates",
      shortDescription: "Swiss editorial agency & studio website featuring smooth case study transitions.",
      fullDescription: "Built for independent studios, architects, and creative directors. Includes masonry project grids, dynamic case-study pages, client roster strips, and contact inquiry drawer.",
      thumbnail: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&q=85",
      ],
      price: 49,
      discountPrice: 36,
      tags: ["portfolio", "agency", "nextjs", "editorial", "motion"],
      fileType: "ZIP",
      fileSize: "14.2 MB",
      software: "Next.js / Framer Motion",
      seller: seller2,
      status: "approved" as const,
      version: "1.3.0",
      createdAt: monthsAgo(2, 2),
    },
    {
      name: "FinLedger Analytics UI Kit",
      slug: "finledger-analytics-ui-kit",
      category: "ui-kits",
      categoryName: "UI Kits",
      shortDescription: "Clean fintech & treasury dashboard kit with 60+ screens, charts, and invoice views.",
      fullDescription: "Designed specifically for finance SaaS, expense platforms, and executive reporting tools. High-clarity numeric typography, status badges, filter bars, and responsive mobile sheets.",
      thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85",
      ],
      price: 68,
      discountPrice: 52,
      tags: ["fintech", "dashboard", "figma", "analytics", "charts"],
      fileType: "FIG",
      fileSize: "38.9 MB",
      software: "Figma",
      seller: seller1,
      status: "approved" as const,
      version: "1.6.0",
      createdAt: monthsAgo(1, 15),
    },
    {
      name: "API Architect Playbook",
      slug: "api-architect-playbook",
      category: "e-books",
      categoryName: "E-Books",
      shortDescription: "Zero-fluff guide to REST design, MongoDB aggregations, JWT auth, and production scaling.",
      fullDescription: "Practical lessons from scaling multi-tenant Node.js APIs. Covers schema modeling, index tuning, webhook idempotency, rate limiting, and zero-downtime deployment patterns.",
      thumbnail: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=85",
      ],
      price: 34,
      discountPrice: null,
      tags: ["backend", "mongodb", "api", "nodejs", "ebook"],
      fileType: "PDF",
      fileSize: "11.5 MB",
      software: "PDF / EPUB",
      seller: seller2,
      status: "approved" as const,
      version: "1.1.0",
      createdAt: monthsAgo(1, 5),
    },
    {
      name: "Verve Geometric Sans Typeface",
      slug: "verve-geometric-sans-typeface",
      category: "fonts-3d",
      categoryName: "Fonts & 3D",
      shortDescription: "9-weight contemporary neo-grotesk font family with variable support and Latin Extended.",
      fullDescription: "Verve brings calm authority to product interfaces, editorial headlines, and brand identities. Includes WOFF2, OTF, TTF, tabular numerals, discretionary ligatures, and desktop/web license.",
      thumbnail: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85",
      ],
      price: 55,
      discountPrice: 42,
      tags: ["font", "typeface", "typography", "variable", "branding"],
      fileType: "OTF",
      fileSize: "6.4 MB",
      software: "OTF / TTF / WOFF2",
      seller: seller3,
      status: "approved" as const,
      version: "1.0.0",
      createdAt: monthsAgo(0, 8),
    },
    // Pending products (for Admin review queue)
    {
      name: "LaunchKit AI SaaS Boilerplate",
      slug: "launchkit-ai-saas-boilerplate",
      category: "source-code",
      categoryName: "Source Code",
      shortDescription: "Next.js AI streaming starter with prompt templates, usage quotas, and clean UI.",
      fullDescription: "A production-oriented AI web app starter featuring streaming response hooks, conversation persistence, rate limiting, and token tracking dashboard.",
      thumbnail: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&q=85",
      ],
      price: 69,
      discountPrice: null,
      tags: ["ai", "nextjs", "streaming", "saas"],
      fileType: "ZIP",
      fileSize: "15.2 MB",
      software: "Next.js / TypeScript",
      seller: seller2,
      status: "pending" as const,
      version: "1.0.0",
      createdAt: monthsAgo(0, 4),
    },
    {
      name: "Atelier Brand Guidelines Deck",
      slug: "atelier-brand-guidelines-deck",
      category: "presentation-templates",
      categoryName: "Presentation Templates",
      shortDescription: "42-slide identity manual covering logo grids, typography, tone, and digital usage.",
      fullDescription: "Clean, agency-ready brand guidelines document tailored for presenting visual identities to clients with clarity and authority.",
      thumbnail: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=1200&q=85",
      ],
      price: 32,
      discountPrice: null,
      tags: ["branding", "guidelines", "deck", "identity"],
      fileType: "PPTX",
      fileSize: "22.8 MB",
      software: "PowerPoint / Figma",
      seller: seller1,
      status: "pending" as const,
      version: "1.0.0",
      createdAt: monthsAgo(0, 2),
    },
    // Rejected product (shows rejectionReason to Seller!)
    {
      name: "Quick Flyer Bundle Vol. 1",
      slug: "quick-flyer-bundle-vol-1",
      category: "graphics-icons",
      categoryName: "Graphics & Icons",
      shortDescription: "Assorted promotional flyer templates exported at 300 DPI.",
      fullDescription: "A starter collection of print-ready event flyers and social media banners.",
      thumbnail: "https://images.unsplash.com/photo-1558655146-d09347e92766?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1558655146-d09347e92766?w=1200&q=85",
      ],
      price: 15,
      discountPrice: null,
      tags: ["flyers", "print", "social"],
      fileType: "PSD",
      fileSize: "52.0 MB",
      software: "Photoshop",
      seller: seller3,
      status: "rejected" as const,
      rejectionReason: "Preview screenshots are too low resolution and font licensing links are missing from the package notes. Please attach high-res previews and resubmit.",
      version: "1.0.0",
      createdAt: monthsAgo(1, 3),
    },
    // Archived product
    {
      name: "Legacy Bootstrap Dashboard Pack",
      slug: "legacy-bootstrap-dashboard-pack",
      category: "website-templates",
      categoryName: "Website Templates",
      shortDescription: "Classic admin dashboard templates preserved for legacy projects.",
      fullDescription: "Archived version superseded by newer Tailwind and Next.js releases.",
      thumbnail: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1200&q=85",
      previewImages: [
        "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1200&q=85",
      ],
      price: 25,
      discountPrice: null,
      tags: ["dashboard", "legacy", "html"],
      fileType: "HTML",
      fileSize: "9.1 MB",
      software: "HTML / CSS",
      seller: seller2,
      status: "archived" as const,
      version: "1.0.0",
      createdAt: monthsAgo(5, 1),
    },
  ];

  const productsCol = collections.products();
  const seededProducts = new Map<string, any>();

  for (const ps of productSeeds) {
    const existing = await productsCol.findOne({ slug: ps.slug });
    const baseDoc = {
      name: ps.name,
      slug: ps.slug,
      category: ps.category,
      categoryName: ps.categoryName,
      shortDescription: ps.shortDescription,
      fullDescription: ps.fullDescription,
      thumbnail: ps.thumbnail,
      previewImages: ps.previewImages,
      price: ps.price,
      discountPrice: ps.discountPrice,
      tags: ps.tags,
      fileType: ps.fileType,
      fileSize: ps.fileSize,
      software: ps.software,
      sellerId: ps.seller.id,
      sellerName: ps.seller.storeName || ps.seller.name,
      sellerImage: ps.seller.image || "",
      sellerVerified: Boolean(ps.seller.sellerVerified),
      status: ps.status,
      rejectionReason: ps.rejectionReason || "",
      version: ps.version,
      storageKey: existing?.storageKey || generateStorageKey(`${ps.slug}.${ps.fileType.toLowerCase()}`),
      updateHistory: existing?.updateHistory || [
        {
          version: ps.version,
          notes: "Polished documentation, responsive layouts, and asset exports.",
          updatedAt: ps.createdAt,
        },
      ],
      createdAt: ps.createdAt,
      updatedAt: new Date(),
    };

    if (!existing) {
      const inserted = await productsCol.insertOne({
        ...baseDoc,
        totalSales: 0,
        averageRating: 0,
        reviewCount: 0,
      });
      seededProducts.set(ps.slug, { ...baseDoc, _id: inserted.insertedId });
    } else {
      await productsCol.updateOne({ _id: existing._id }, { $set: baseDoc });
      seededProducts.set(ps.slug, { ...existing, ...baseDoc });
    }
  }

  // 4. Historical Paid Orders & Verified Payments (creates real aggregation curves over 6 months!)
  const ordersCol = collections.orders();
  const paymentsCol = collections.payments();
  const orderSpecs = [
    { orderId: "PM-SEED-1001", buyer: buyer1, slugs: ["meridian-saas-nextjs-kit", "kinetic-line-icon-library"], date: monthsAgo(5, 14) },
    { orderId: "PM-SEED-1002", buyer: buyer2, slugs: ["atlas-design-system-4"], date: monthsAgo(5, 22) },
    { orderId: "PM-SEED-1003", buyer: buyer3, slugs: ["pulse-commerce-fullstack-starter"], date: monthsAgo(4, 11) },
    { orderId: "PM-SEED-1004", buyer: buyer1, slugs: ["atlas-design-system-4", "nordic-series-a-pitch-deck"], date: monthsAgo(4, 20) },
    { orderId: "PM-SEED-1005", buyer: buyer2, slugs: ["editorial-tech-illustrations"], date: monthsAgo(3, 9) },
    { orderId: "PM-SEED-1006", buyer: buyer3, slugs: ["meridian-saas-nextjs-kit", "api-architect-playbook"], date: monthsAgo(3, 18) },
    { orderId: "PM-SEED-1007", buyer: buyer1, slugs: ["practical-design-engineering-handbook", "glass-stone-3d-render-pack"], date: monthsAgo(2, 12) },
    { orderId: "PM-SEED-1008", buyer: buyer2, slugs: ["chronicle-agency-portfolio-template", "nordic-series-a-pitch-deck"], date: monthsAgo(2, 24) },
    { orderId: "PM-SEED-1009", buyer: buyer3, slugs: ["finledger-analytics-ui-kit", "pulse-commerce-fullstack-starter"], date: monthsAgo(1, 14) },
    { orderId: "PM-SEED-1010", buyer: buyer1, slugs: ["finledger-analytics-ui-kit", "verve-geometric-sans-typeface"], date: monthsAgo(1, 21) },
    { orderId: "PM-SEED-1011", buyer: buyer2, slugs: ["atlas-design-system-4", "verve-geometric-sans-typeface"], date: monthsAgo(0, 6) },
    { orderId: "PM-SEED-1012", buyer: buyer3, slugs: ["meridian-saas-nextjs-kit", "editorial-tech-illustrations"], date: monthsAgo(0, 12) },
  ];

  // Reset sales counters before re-tallying seeded orders idempotently
  await productsCol.updateMany({}, { $set: { totalSales: 0 } });
  const salesTally = new Map<string, number>();

  for (const spec of orderSpecs) {
    const items: OrderItem[] = spec.slugs
      .map((slug) => seededProducts.get(slug))
      .filter(Boolean)
      .map((p) => {
        const unitPrice = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
        const grossSale = roundMoney(unitPrice);
        const commission = roundMoney(grossSale * 0.1);
        const net = roundMoney(grossSale - commission);
        salesTally.set(p._id.toString(), (salesTally.get(p._id.toString()) || 0) + 1);
        return {
          productId: p._id.toString(),
          productName: p.name,
          thumbnail: p.thumbnail,
          category: p.categoryName,
          fileType: p.fileType,
          fileSize: p.fileSize,
          sellerId: p.sellerId,
          sellerName: p.sellerName,
          quantity: 1,
          unitPrice: grossSale,
          regularPrice: p.price,
          grossSale,
          platformCommission: commission,
          sellerNetEarnings: net,
          downloadCount: 1,
          lastDownloadedAt: spec.date,
        };
      });

    const subtotal = roundMoney(items.reduce((s, i) => s + i.grossSale, 0));
    const txId = `pi_seed_${spec.orderId.toLowerCase()}`;

    await ordersCol.updateOne(
      { orderId: spec.orderId },
      {
        $set: {
          orderId: spec.orderId,
          buyerId: spec.buyer.id,
          buyerName: spec.buyer.name,
          buyerEmail: spec.buyer.email,
          items,
          subtotal,
          discount: 0,
          couponCode: null,
          finalAmount: subtotal,
          currency: "USD",
          paymentGateway: "stripe",
          paymentStatus: "paid",
          orderStatus: "completed",
          stripeSessionId: `cs_seed_${spec.orderId.toLowerCase()}`,
          transactionId: txId,
          validationDate: spec.date,
          createdAt: spec.date,
          updatedAt: spec.date,
        },
      },
      { upsert: true }
    );

    await paymentsCol.updateOne(
      { orderId: spec.orderId },
      {
        $set: {
          transactionId: txId,
          orderId: spec.orderId,
          buyerId: spec.buyer.id,
          buyerEmail: spec.buyer.email,
          gateway: "stripe",
          stripeSessionId: `cs_seed_${spec.orderId.toLowerCase()}`,
          paymentIntentId: txId,
          amount: subtotal,
          currency: "USD",
          status: "paid",
          validationDetails: {
            mode: "payment",
            paymentStatus: "paid",
            currency: "USD",
            amountTotal: subtotal,
            verifiedVia: "seed_verified",
          },
          validationDate: spec.date,
          createdAt: spec.date,
          updatedAt: spec.date,
        },
      },
      { upsert: true }
    );
  }

  for (const [productId, count] of salesTally.entries()) {
    const p = Array.from(seededProducts.values()).find((x) => x._id.toString() === productId);
    if (p) {
      await productsCol.updateOne({ _id: p._id }, { $set: { totalSales: count } });
    }
  }

  // 5. Genuine Reviews matching verified orders
  const reviewsCol = collections.reviews();
  const reviewSpecs = [
    { slug: "meridian-saas-nextjs-kit", buyer: buyer1, orderId: "PM-SEED-1001", rating: 5, comment: "Shipped our SaaS landing page and docs in a single weekend. Typography rhythm and responsive spacing are genuinely top-notch.", date: monthsAgo(4, 2) },
    { slug: "atlas-design-system-4", buyer: buyer2, orderId: "PM-SEED-1002", rating: 5, comment: "Finally a Figma design system that feels engineered rather than bloated. Token naming saved our design team hours immediately.", date: monthsAgo(4, 6) },
    { slug: "pulse-commerce-fullstack-starter", buyer: buyer3, orderId: "PM-SEED-1003", rating: 5, comment: "The Stripe webhook verification and RBAC middleware alone saved me two weeks of setup work. Super clean TypeScript codebase.", date: monthsAgo(3, 19) },
    { slug: "nordic-series-a-pitch-deck", buyer: buyer1, orderId: "PM-SEED-1004", rating: 5, comment: "Our investors specifically complimented the clarity of the metrics slides. Effortless to adapt to our own brand palette.", date: monthsAgo(3, 25) },
    { slug: "editorial-tech-illustrations", buyer: buyer2, orderId: "PM-SEED-1005", rating: 4, comment: "Distinctive geometric aesthetic that fits right into our onboarding flow. Would love even more fintech scenes in the next update.", date: monthsAgo(2, 16) },
    { slug: "api-architect-playbook", buyer: buyer3, orderId: "PM-SEED-1006", rating: 5, comment: "Practical, crisp, and grounded in real production architecture. The MongoDB aggregation chapters were immediately useful.", date: monthsAgo(2, 22) },
    { slug: "practical-design-engineering-handbook", buyer: buyer1, orderId: "PM-SEED-1007", rating: 5, comment: "The clearest explanation of optical spacing, grid balance, and subtle motion I have read all year.", date: monthsAgo(1, 20) },
    { slug: "finledger-analytics-ui-kit", buyer: buyer3, orderId: "PM-SEED-1009", rating: 5, comment: "Clean data hierarchy and legible tables even with dense financial metrics. Easy copy-paste into client prototypes.", date: monthsAgo(0, 10) },
  ];

  for (const rs of reviewSpecs) {
    const p = seededProducts.get(rs.slug);
    if (!p) continue;
    await reviewsCol.updateOne(
      { productId: p._id.toString(), buyerId: rs.buyer.id },
      {
        $set: {
          productId: p._id.toString(),
          productName: p.name,
          productThumbnail: p.thumbnail,
          buyerId: rs.buyer.id,
          buyerName: rs.buyer.name,
          buyerImage: rs.buyer.image || "",
          sellerId: p.sellerId,
          orderId: rs.orderId,
          rating: rs.rating,
          comment: rs.comment,
          status: "active",
          createdAt: rs.date,
          updatedAt: rs.date,
        },
      },
      { upsert: true }
    );
  }

  // Recalculate product ratings from real reviews using MongoDB aggregation
  const ratingAgg = await reviewsCol
    .aggregate([
      { $match: { status: "active" } },
      { $group: { _id: "$productId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ])
    .toArray();
  for (const row of ratingAgg) {
    const p = Array.from(seededProducts.values()).find((x) => x._id.toString() === row._id);
    if (p) {
      await productsCol.updateOne(
        { _id: p._id },
        { $set: { averageRating: Math.round(row.avg * 10) / 10, reviewCount: row.count } }
      );
    }
  }

  console.log("✅ Seed completed successfully!");
  console.log("   Demo Accounts:");
  console.log(`   - Admin:  ${env.seedAdminEmail} / ${env.seedAdminPassword}`);
  console.log("   - Seller: aria@ateliergrid.dev / Password123!");
  console.log("   - Seller: marcus@monolithcode.dev / Password123!");
  console.log("   - Buyer:  buyer@pixelmart.dev / Password123!");
  console.log("   - Buyer (Pending Seller App): sophia@northstar.io / Password123!");
  console.log("   Active Coupons: WELCOME15 (15% off $20+), CREATOR20 ($20 off $60+)");
}

seed()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDB();
  });
