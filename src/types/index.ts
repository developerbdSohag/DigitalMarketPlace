export type UserRole = "buyer" | "seller" | "admin";
export type AccountStatus = "active" | "blocked";
export type ProductStatus = "pending" | "approved" | "rejected" | "archived";

export interface SellerApplication {
  storeName: string;
  storeDescription: string;
  portfolioUrl?: string;
  specialty?: string;
  country?: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface SellerVerification {
  status: "none" | "pending" | "verified" | "rejected";
  businessName?: string;
  portfolioUrl?: string;
  notes?: string;
  rejectionReason?: string;
  submittedAt?: string;
}

export interface UserProfile {
  id: string;
  _id?: string;
  name: string;
  email: string;
  image?: string;
  photoURL?: string;
  role: UserRole;
  status: AccountStatus;
  phone?: string;
  bio?: string;
  location?: string;
  website?: string;
  storeName?: string;
  storeDescription?: string;
  sellerVerified?: boolean;
  sellerApplication?: SellerApplication | null;
  sellerVerification?: SellerVerification | null;
  wishlist?: string[];
  createdAt?: string;
}

export interface Category {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  productCount?: number;
  isActive: boolean;
}

export interface ProductUpdateLog {
  version: string;
  notes: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  category: string;
  categoryName?: string;
  shortDescription: string;
  fullDescription: string;
  thumbnail: string;
  previewImages: string[];
  price: number;
  discountPrice?: number | null;
  effectivePrice?: number;
  tags: string[];
  fileType: string;
  fileSize: string;
  software?: string;
  demoUrl?: string;
  sellerId: string;
  sellerName: string;
  sellerImage?: string;
  sellerVerified?: boolean;
  status: ProductStatus;
  rejectionReason?: string;
  totalSales: number;
  averageRating: number;
  reviewCount: number;
  version?: string;
  updateHistory?: ProductUpdateLog[];
  hasPurchased?: boolean;
  hasPrivateFile?: boolean;
  seller?: {
    id: string;
    name: string;
    image?: string;
    bio?: string;
    sellerVerified?: boolean;
    joinedAt?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface CreatorSummary {
  id: string;
  name: string;
  storeName?: string;
  image?: string;
  bio?: string;
  location?: string;
  sellerVerified?: boolean;
  publishedProducts: number;
  totalSales: number;
  averageRating: number;
}

export interface Review {
  id: string;
  _id?: string;
  productId: string;
  productName: string;
  productThumbnail?: string;
  buyerId: string;
  buyerName: string;
  buyerImage?: string;
  sellerId: string;
  orderId: string;
  rating: number;
  comment: string;
  status: "active" | "removed";
  moderationReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  thumbnail: string;
  category: string;
  fileType: string;
  fileSize: string;
  sellerId: string;
  sellerName: string;
  quantity: number;
  unitPrice: number;
  regularPrice: number;
  grossSale: number;
  platformCommission: number;
  sellerNetEarnings: number;
  downloadCount?: number;
  lastDownloadedAt?: string | null;
  currentVersion?: string;
  hasNewUpdate?: boolean;
  latestUpdate?: ProductUpdateLog | null;
}

export interface Order {
  id: string;
  _id?: string;
  orderId: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  finalAmount: number;
  currency: string;
  paymentGateway: string;
  paymentStatus: "pending" | "paid" | "failed" | "cancelled";
  orderStatus: "pending" | "completed" | "failed" | "cancelled";
  transactionId?: string;
  stripeSessionId?: string;
  validationDate?: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  _id?: string;
  transactionId: string;
  orderId: string;
  buyerId: string;
  buyerEmail: string;
  gateway: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled";
  validationDetails?: {
    mode?: string;
    paymentStatus?: string;
    currency?: string;
    amountTotal?: number;
    verifiedVia?: string;
  };
  validationDate?: string | null;
  createdAt: string;
}

export interface Coupon {
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minSpend: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
  description?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext?: boolean;
  hasPrev?: boolean;
}
