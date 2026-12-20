import type { Category, CreatorSummary, PaginationMeta, Product, Review } from "@/types";

export const SHOWCASE_CATEGORIES: Category[] = [
  {
    id: "cat-website-templates",
    name: "Website Templates",
    slug: "website-templates",
    description: "Production Next.js, Framer, and HTML templates for SaaS, agencies, and portfolios.",
    icon: "Globe",
    productCount: 2,
    isActive: true,
  },
  {
    id: "cat-ui-kits",
    name: "UI Kits",
    slug: "ui-kits",
    description: "Scalable Figma & Sketch design systems with tokens, variables, and auto-layout.",
    icon: "LayoutGrid",
    productCount: 2,
    isActive: true,
  },
  {
    id: "cat-source-code",
    name: "Source Code",
    slug: "source-code",
    description: "Full-stack boilerplates, component libraries, and starter kits built with TypeScript.",
    icon: "Code2",
    productCount: 1,
    isActive: true,
  },
  {
    id: "cat-graphics-icons",
    name: "Graphics & Icons",
    slug: "graphics-icons",
    description: "Crisp vector icon sets, editorial textures, mockups, and brand marks.",
    icon: "Shapes",
    productCount: 1,
    isActive: true,
  },
  {
    id: "cat-illustrations",
    name: "Illustrations",
    slug: "illustrations",
    description: "Custom SVG and PNG illustration packs crafted for modern digital products.",
    icon: "Palette",
    productCount: 1,
    isActive: true,
  },
  {
    id: "cat-e-books",
    name: "E-Books",
    slug: "e-books",
    description: "In-depth handbooks on engineering, product design, typography, and growth.",
    icon: "BookOpen",
    productCount: 2,
    isActive: true,
  },
  {
    id: "cat-presentation-templates",
    name: "Presentation Templates",
    slug: "presentation-templates",
    description: "Investor pitch decks, keynote systems, and brand strategy slides.",
    icon: "Presentation",
    productCount: 1,
    isActive: true,
  },
  {
    id: "cat-fonts-3d",
    name: "Fonts & 3D",
    slug: "fonts-3d",
    description: "Independent display typefaces and studio-lit 3D render collections.",
    icon: "Box",
    productCount: 2,
    isActive: true,
  },
];

export const SHOWCASE_CREATORS: CreatorSummary[] = [
  {
    id: "creator-aria",
    name: "Aria Chen",
    storeName: "Atelier Grid",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80",
    bio: "Product designer focused on calm, accessible interfaces and scalable Figma component architecture.",
    location: "Singapore",
    sellerVerified: true,
    publishedProducts: 4,
    totalSales: 248,
    averageRating: 4.9,
  },
  {
    id: "creator-marcus",
    name: "Marcus Vance",
    storeName: "Monolith Code",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    bio: "Staff frontend engineer sharing battle-tested templates, dashboards, and architecture playbooks.",
    location: "Berlin, Germany",
    sellerVerified: true,
    publishedProducts: 4,
    totalSales: 312,
    averageRating: 4.9,
  },
  {
    id: "creator-nadia",
    name: "Nadia Rahman",
    storeName: "Ink & Form",
    image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80",
    bio: "Visual storyteller and art director designing memorable brand systems and launch decks.",
    location: "Toronto, Canada",
    sellerVerified: true,
    publishedProducts: 4,
    totalSales: 186,
    averageRating: 4.8,
  },
  {
    id: "creator-daniel",
    name: "Liam Patel",
    storeName: "Nova Foundry",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    bio: "Independent type designer and 3D artist crafting luminous launch visuals and neo-grotesk fonts.",
    location: "London, UK",
    sellerVerified: true,
    publishedProducts: 3,
    totalSales: 142,
    averageRating: 4.8,
  },
];

export const SHOWCASE_PRODUCTS: Product[] = [
  {
    id: "pm-meridian-saas-nextjs",
    slug: "meridian-saas-nextjs-kit",
    name: "Meridian SaaS Next.js Kit",
    category: "website-templates",
    categoryName: "Website Templates",
    shortDescription:
      "Minimalist Next.js App Router marketing & docs template crafted for B2B developer tools.",
    fullDescription:
      "Meridian is a thoughtfully structured Next.js 15 & Tailwind CSS template built for modern SaaS founders. Includes 18 responsive sections, pricing toggle, interactive changelog, MDX documentation layout, light/dark tokens, SEO metadata helpers, and clean TypeScript components.",
    thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=85",
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85",
    ],
    price: 59,
    discountPrice: 44,
    effectivePrice: 44,
    tags: ["nextjs", "next.js", "saas", "tailwind", "typescript", "dashboard", "landing-page"],
    fileType: "ZIP",
    fileSize: "18.4 MB",
    software: "Next.js 15 / VS Code",
    sellerId: "creator-marcus",
    sellerName: "Monolith Code",
    sellerImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 148,
    averageRating: 4.9,
    reviewCount: 24,
    version: "2.1.0",
    createdAt: "2026-11-18T10:00:00.000Z",
  },
  {
    id: "pm-atlas-design-system",
    slug: "atlas-design-system-4",
    name: "Atlas Design System 4.0",
    category: "ui-kits",
    categoryName: "UI Kits",
    shortDescription:
      "1,400+ accessible Figma components with variable tokens, auto-layout, and WCAG AA contrast.",
    fullDescription:
      "Atlas Design System gives product teams a rock-solid foundation in Figma. Featuring semantic color tokens, responsive auto-layout grids, 90+ data table & dashboard patterns, form states, modals, command palettes, and complete component documentation.",
    thumbnail: "/images/showcase/ui-systems.jpg",
    previewImages: [
      "/images/showcase/ui-systems.jpg",
      "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=1200&q=85",
    ],
    price: 79,
    discountPrice: 59,
    effectivePrice: 59,
    tags: ["figma", "ui-kit", "ui-systems", "design-system", "tokens", "dashboard"],
    fileType: "FIG",
    fileSize: "42.6 MB",
    software: "Figma",
    sellerId: "creator-aria",
    sellerName: "Atelier Grid",
    sellerImage: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 126,
    averageRating: 5.0,
    reviewCount: 31,
    version: "4.0.2",
    createdAt: "2026-11-26T10:00:00.000Z",
  },
  {
    id: "pm-pulse-commerce-starter",
    slug: "pulse-commerce-fullstack-starter",
    name: "Pulse Commerce Full-Stack Starter",
    category: "source-code",
    categoryName: "Source Code",
    shortDescription:
      "TypeScript e-commerce monorepo with Stripe Checkout, auth, webhooks, and admin analytics.",
    fullDescription:
      "Skip weeks of boilerplate with Pulse Commerce. Ships with clean modular Express APIs, MongoDB indexing patterns, Stripe webhook idempotency, role-based access control, email-ready order receipts, and a responsive Next.js storefront.",
    thumbnail: "/images/showcase/source-code.jpg",
    previewImages: [
      "/images/showcase/source-code.jpg",
      "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=85",
    ],
    price: 89,
    discountPrice: null,
    effectivePrice: 89,
    tags: ["typescript", "nextjs", "next.js", "express", "mongodb", "stripe", "source-code", "dashboard"],
    fileType: "ZIP",
    fileSize: "24.1 MB",
    software: "Node.js / TypeScript",
    sellerId: "creator-marcus",
    sellerName: "Monolith Code",
    sellerImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 98,
    averageRating: 4.9,
    reviewCount: 19,
    version: "1.4.0",
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "pm-nordic-pitch-deck",
    slug: "nordic-series-a-pitch-deck",
    name: "Nordic Series A Pitch Deck",
    category: "presentation-templates",
    categoryName: "Presentation Templates",
    shortDescription:
      "64 crisp investor slides built with editorial grids, editable charts, and financial tables.",
    fullDescription:
      "Designed for founders raising Seed to Series B. Includes narrative flow templates, cohort retention charts, market sizing slides, team bios, roadmap layouts, and product mockup frames in both Figma and PowerPoint formats.",
    thumbnail: "/images/showcase/pitch-decks.jpg",
    previewImages: [
      "/images/showcase/pitch-decks.jpg",
      "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&q=85",
    ],
    price: 39,
    discountPrice: 29,
    effectivePrice: 29,
    tags: ["pitch-deck", "pitch deck", "keynote", "powerpoint", "startup", "slides", "figma"],
    fileType: "PPTX",
    fileSize: "31.2 MB",
    software: "PowerPoint / Keynote",
    sellerId: "creator-nadia",
    sellerName: "Ink & Form",
    sellerImage: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 112,
    averageRating: 4.9,
    reviewCount: 22,
    version: "1.2.0",
    createdAt: "2026-12-04T10:00:00.000Z",
  },
  {
    id: "pm-kinetic-icon-library",
    slug: "kinetic-line-icon-library",
    name: "Kinetic Line Icon Library",
    category: "graphics-icons",
    categoryName: "Graphics & Icons",
    shortDescription:
      "2,200 precision-aligned vector icons across 18 categories in SVG, React, and Figma.",
    fullDescription:
      "Drawn on a strict 24px optical grid with consistent 1.75px stroke weight. Exported cleanly as optimized SVG sprites, tree-shakeable React components, and searchable Figma variants.",
    thumbnail: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=85",
    ],
    price: 29,
    discountPrice: null,
    effectivePrice: 29,
    tags: ["icons", "svg", "vector", "react", "figma", "graphics"],
    fileType: "SVG",
    fileSize: "12.8 MB",
    software: "Figma / Illustrator",
    sellerId: "creator-aria",
    sellerName: "Atelier Grid",
    sellerImage: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 91,
    averageRating: 4.8,
    reviewCount: 16,
    version: "3.0.0",
    createdAt: "2026-11-29T10:00:00.000Z",
  },
  {
    id: "pm-editorial-illustrations",
    slug: "editorial-tech-illustrations",
    name: "Editorial Tech Illustrations",
    category: "illustrations",
    categoryName: "Illustrations",
    shortDescription:
      "48 hand-crafted vector scenes for onboarding, empty states, and product marketing pages.",
    fullDescription:
      "Move past generic flat art with crisp geometric ink-and-accent scenes tailored for fintech, AI, productivity, and developer tools. Easy global palette swap in Figma & Illustrator.",
    thumbnail: "/images/showcase/illustrations.jpg",
    previewImages: [
      "/images/showcase/illustrations.jpg",
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=1200&q=85",
    ],
    price: 45,
    discountPrice: 34,
    effectivePrice: 34,
    tags: ["illustrations", "onboarding", "svg", "editorial", "marketing", "3d"],
    fileType: "AI",
    fileSize: "64.5 MB",
    software: "Adobe Illustrator / Figma",
    sellerId: "creator-nadia",
    sellerName: "Ink & Form",
    sellerImage: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 84,
    averageRating: 4.8,
    reviewCount: 14,
    version: "1.1.0",
    createdAt: "2026-12-08T10:00:00.000Z",
  },
  {
    id: "pm-design-engineering-handbook",
    slug: "practical-design-engineering-handbook",
    name: "Practical Design Engineering Handbook",
    category: "e-books",
    categoryName: "E-Books",
    shortDescription:
      "210-page illustrated guide to spacing systems, micro-interactions, typography, and motion.",
    fullDescription:
      "A concise field manual bridging visual design and production frontend code. Covers optical alignment, fluid type scales, accessible color contrast, CSS architecture, and Framer Motion choreography.",
    thumbnail: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=1200&q=85",
    ],
    price: 28,
    discountPrice: 19,
    effectivePrice: 19,
    tags: ["ebook", "e-book", "design-engineering", "typography", "css", "pdf"],
    fileType: "PDF",
    fileSize: "19.7 MB",
    software: "PDF / Any Reader",
    sellerId: "creator-aria",
    sellerName: "Atelier Grid",
    sellerImage: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 76,
    averageRating: 4.9,
    reviewCount: 18,
    version: "2.0.0",
    createdAt: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "pm-finledger-dashboard-kit",
    slug: "finledger-analytics-ui-kit",
    name: "FinLedger Analytics UI Kit",
    category: "ui-kits",
    categoryName: "UI Kits",
    shortDescription:
      "Clean fintech & treasury dashboard kit with 60+ screens, charts, and invoice views.",
    fullDescription:
      "Designed specifically for finance SaaS, expense platforms, and executive reporting tools. High-clarity numeric typography, status badges, filter bars, and responsive mobile sheets.",
    thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85",
    ],
    price: 68,
    discountPrice: 52,
    effectivePrice: 52,
    tags: ["fintech", "dashboard", "figma", "analytics", "charts", "ui-kit"],
    fileType: "FIG",
    fileSize: "38.9 MB",
    software: "Figma",
    sellerId: "creator-aria",
    sellerName: "Atelier Grid",
    sellerImage: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 103,
    averageRating: 4.9,
    reviewCount: 21,
    version: "1.6.0",
    createdAt: "2026-12-12T10:00:00.000Z",
  },
  {
    id: "pm-glass-stone-3d",
    slug: "glass-stone-3d-render-pack",
    name: "Glass & Stone 3D Render Pack",
    category: "fonts-3d",
    categoryName: "Fonts & 3D",
    shortDescription:
      "36 studio-lit architectural 3D shapes with transparent PNGs and editable Blender scenes.",
    fullDescription:
      "Tactile minimalist 3D primitives crafted for hero banners, case study covers, and product launch graphics. Includes 4K transparent PNG renders and source `.blend` lighting rigs.",
    thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1200&q=85",
    ],
    price: 49,
    discountPrice: null,
    effectivePrice: 49,
    tags: ["3d", "blender", "renders", "abstract", "png", "fonts"],
    fileType: "BLEND",
    fileSize: "148.0 MB",
    software: "Blender 4.x",
    sellerId: "creator-daniel",
    sellerName: "Nova Foundry",
    sellerImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 67,
    averageRating: 4.8,
    reviewCount: 11,
    version: "1.0.0",
    createdAt: "2026-12-14T10:00:00.000Z",
  },
  {
    id: "pm-chronicle-portfolio",
    slug: "chronicle-agency-portfolio-template",
    name: "Chronicle Agency Portfolio Template",
    category: "website-templates",
    categoryName: "Website Templates",
    shortDescription:
      "Swiss editorial agency & studio website featuring smooth case study transitions.",
    fullDescription:
      "Built for independent studios, architects, and creative directors. Includes masonry project grids, dynamic case-study pages, client roster strips, and contact inquiry drawer.",
    thumbnail: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&q=85",
    ],
    price: 49,
    discountPrice: 36,
    effectivePrice: 36,
    tags: ["portfolio", "agency", "nextjs", "next.js", "editorial", "motion"],
    fileType: "ZIP",
    fileSize: "14.2 MB",
    software: "Next.js / Framer Motion",
    sellerId: "creator-marcus",
    sellerName: "Monolith Code",
    sellerImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 72,
    averageRating: 4.8,
    reviewCount: 13,
    version: "1.3.0",
    createdAt: "2026-12-15T10:00:00.000Z",
  },
  {
    id: "pm-api-architect-playbook",
    slug: "api-architect-playbook",
    name: "API Architect Playbook",
    category: "e-books",
    categoryName: "E-Books",
    shortDescription:
      "Zero-fluff guide to REST design, MongoDB aggregations, JWT auth, and production scaling.",
    fullDescription:
      "Practical lessons from scaling multi-tenant Node.js APIs. Covers schema modeling, index tuning, webhook idempotency, rate limiting, and zero-downtime deployment patterns.",
    thumbnail: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=85",
    ],
    price: 34,
    discountPrice: null,
    effectivePrice: 34,
    tags: ["backend", "mongodb", "api", "nodejs", "ebook", "e-book"],
    fileType: "PDF",
    fileSize: "11.5 MB",
    software: "PDF / EPUB",
    sellerId: "creator-marcus",
    sellerName: "Monolith Code",
    sellerImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 64,
    averageRating: 4.9,
    reviewCount: 15,
    version: "1.1.0",
    createdAt: "2026-12-16T10:00:00.000Z",
  },
  {
    id: "pm-verve-sans-font",
    slug: "verve-geometric-sans-typeface",
    name: "Verve Geometric Sans Typeface",
    category: "fonts-3d",
    categoryName: "Fonts & 3D",
    shortDescription:
      "9-weight contemporary neo-grotesk font family with variable support and Latin Extended.",
    fullDescription:
      "Verve brings calm authority to product interfaces, editorial headlines, and brand identities. Includes WOFF2, OTF, TTF, tabular numerals, discretionary ligatures, and desktop/web license.",
    thumbnail: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85",
    previewImages: [
      "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85",
    ],
    price: 55,
    discountPrice: 42,
    effectivePrice: 42,
    tags: ["font", "fonts", "typeface", "typography", "variable", "branding"],
    fileType: "OTF",
    fileSize: "6.4 MB",
    software: "OTF / TTF / WOFF2",
    sellerId: "creator-daniel",
    sellerName: "Nova Foundry",
    sellerImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    sellerVerified: true,
    status: "approved",
    totalSales: 58,
    averageRating: 4.7,
    reviewCount: 9,
    version: "1.0.0",
    createdAt: "2026-12-17T10:00:00.000Z",
  },
];

export const SHOWCASE_REVIEWS: Review[] = [
  {
    id: "rev-1",
    productId: "pm-meridian-saas-nextjs",
    productName: "Meridian SaaS Next.js Kit",
    buyerId: "buyer-1",
    buyerName: "Daniel Brooks",
    buyerImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    sellerId: "creator-marcus",
    orderId: "PM-DEMO-1001",
    rating: 5,
    comment:
      "Shipped our SaaS landing page and docs in a single weekend. Typography rhythm and responsive spacing are genuinely top-notch.",
    status: "active",
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "rev-2",
    productId: "pm-atlas-design-system",
    productName: "Atlas Design System 4.0",
    buyerId: "buyer-2",
    buyerName: "Sophia Lindqvist",
    buyerImage: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
    sellerId: "creator-aria",
    orderId: "PM-DEMO-1002",
    rating: 5,
    comment:
      "Finally a Figma design system that feels engineered rather than bloated. Token naming saved our design team hours immediately.",
    status: "active",
    createdAt: "2026-12-03T10:00:00.000Z",
  },
  {
    id: "rev-3",
    productId: "pm-pulse-commerce-starter",
    productName: "Pulse Commerce Full-Stack Starter",
    buyerId: "buyer-3",
    buyerName: "Tariq Ahmed",
    buyerImage: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80",
    sellerId: "creator-marcus",
    orderId: "PM-DEMO-1003",
    rating: 5,
    comment:
      "The Stripe webhook verification and RBAC middleware alone saved me two weeks of setup work. Super clean TypeScript codebase.",
    status: "active",
    createdAt: "2026-12-05T10:00:00.000Z",
  },
  {
    id: "rev-4",
    productId: "pm-nordic-pitch-deck",
    productName: "Nordic Series A Pitch Deck",
    buyerId: "buyer-1",
    buyerName: "Daniel Brooks",
    buyerImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    sellerId: "creator-nadia",
    orderId: "PM-DEMO-1004",
    rating: 5,
    comment:
      "Our investors specifically complimented the clarity of the metrics slides. Effortless to adapt to our own brand palette.",
    status: "active",
    createdAt: "2026-12-09T10:00:00.000Z",
  },
  {
    id: "rev-5",
    productId: "pm-editorial-illustrations",
    productName: "Editorial Tech Illustrations",
    buyerId: "buyer-2",
    buyerName: "Sophia Lindqvist",
    buyerImage: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80",
    sellerId: "creator-nadia",
    orderId: "PM-DEMO-1005",
    rating: 4,
    comment:
      "Distinctive geometric aesthetic that fits right into our onboarding flow. Crisp exports for both light and dark surfaces.",
    status: "active",
    createdAt: "2026-12-11T10:00:00.000Z",
  },
  {
    id: "rev-6",
    productId: "pm-finledger-dashboard-kit",
    productName: "FinLedger Analytics UI Kit",
    buyerId: "buyer-3",
    buyerName: "Tariq Ahmed",
    buyerImage: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80",
    sellerId: "creator-aria",
    orderId: "PM-DEMO-1006",
    rating: 5,
    comment:
      "Clean data hierarchy and legible tables even with dense financial metrics. Easy copy-paste into client prototypes.",
    status: "active",
    createdAt: "2026-12-14T10:00:00.000Z",
  },
];

export const SHOWCASE_FILE_TYPES = Array.from(
  new Set(SHOWCASE_PRODUCTS.map((p) => p.fileType))
).sort();

export interface ShowcaseQueryParams {
  q?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  rating?: string;
  fileType?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export function queryShowcaseProducts(params: ShowcaseQueryParams): {
  data: Product[];
  pagination: PaginationMeta;
} {
  const {
    q = "",
    category = "all",
    minPrice = "",
    maxPrice = "",
    rating = "",
    fileType = "all",
    sort = "newest",
    page = 1,
    limit = 9,
  } = params;

  let filtered = [...SHOWCASE_PRODUCTS];

  if (category && category !== "all") {
    const c = category.toLowerCase();
    filtered = filtered.filter((p) => p.category.toLowerCase() === c);
  }

  if (fileType && fileType !== "all") {
    const ft = fileType.toLowerCase();
    filtered = filtered.filter((p) => p.fileType.toLowerCase() === ft);
  }

  const minP = minPrice ? Number(minPrice) : null;
  const maxP = maxPrice ? Number(maxPrice) : null;
  if (minP !== null && !Number.isNaN(minP)) {
    filtered = filtered.filter((p) => (p.discountPrice ?? p.price) >= minP);
  }
  if (maxP !== null && !Number.isNaN(maxP)) {
    filtered = filtered.filter((p) => (p.discountPrice ?? p.price) <= maxP);
  }

  const minR = rating ? Number(rating) : null;
  if (minR !== null && !Number.isNaN(minR) && minR > 0) {
    filtered = filtered.filter((p) => p.averageRating >= minR);
  }

  const keyword = q.trim().toLowerCase();
  if (keyword) {
    const normalized = keyword.replace(/[.-]/g, "");
    filtered = filtered.filter((p) => {
      const hay = [
        p.name,
        p.shortDescription,
        p.fullDescription,
        p.categoryName || "",
        p.sellerName,
        p.software || "",
        p.fileType,
        ...(p.tags || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(keyword) || hay.replace(/[.-]/g, "").includes(normalized);
    });
  }

  if (sort === "price_asc") {
    filtered.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
  } else if (sort === "price_desc") {
    filtered.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
  } else if (sort === "popular" || sort === "best_selling") {
    filtered.sort((a, b) => b.totalSales - a.totalSales);
  } else if (sort === "rating") {
    filtered.sort((a, b) => b.averageRating - a.averageRating);
  } else {
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const total = filtered.length;
  const pageSize = Math.max(limit, 1);
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    data: filtered.slice(start, start + pageSize),
    pagination: {
      total,
      page: safePage,
      pageSize,
      totalPages,
      hasNext: safePage < totalPages,
      hasPrev: safePage > 1,
    },
  };
}
