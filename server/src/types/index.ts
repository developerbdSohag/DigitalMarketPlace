export type UserRole = "buyer" | "seller" | "admin";
export type AccountStatus = "active" | "blocked";
export type ProductStatus = "pending" | "approved" | "rejected" | "archived";
export type ApplicationStatus = "pending" | "approved" | "rejected";
export type PaymentStatus = "pending" | "paid" | "failed" | "cancelled";
export type OrderStatus = "pending" | "completed" | "failed" | "cancelled";

export interface SellerApplication {
  storeName: string;
  storeDescription: string;
  portfolioUrl?: string;
  specialty?: string;
  country?: string;
  status: ApplicationStatus;
  rejectionReason?: string;
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
}

export interface SellerVerification {
  status: "none" | "pending" | "verified" | "rejected";
  businessName?: string;
  portfolioUrl?: string;
  notes?: string;
  rejectionReason?: string;
  submittedAt?: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
}

export interface UserDoc {
  _id?: any;
  id?: string;
  name: string;
  email: string;
  emailVerified?: boolean;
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
  sellerApplication?: SellerApplication | null;
  sellerVerification?: SellerVerification | null;
  sellerVerified?: boolean;
  wishlist?: string[];
  cart?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CouponItem {
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minSpend: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  usedBy: string[];
  expiresAt: Date;
  isActive: boolean;
  description?: string;
  createdAt: Date;
}

export interface CategoryDoc {
  _id?: any;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  isActive: boolean;
  isSystem?: boolean;
  coupons?: CouponItem[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductUpdateLog {
  version: string;
  notes: string;
  updatedAt: Date;
}

export interface ProductFilePayload {
  storageKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64?: string;
}

export interface ProductDoc {
  _id?: any;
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
  tags: string[];
  fileType: string;
  fileSize: string;
  storageKey: string;
  fileMeta?: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64?: string;
  };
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
  demoUrl?: string;
  software?: string;
  createdAt: Date;
  updatedAt: Date;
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
  lastDownloadedAt?: Date | null;
  downloadCount?: number;
}

export interface OrderDoc {
  _id?: any;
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
  paymentGateway: "stripe" | "sslcommerz";
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  stripeSessionId?: string;
  transactionId?: string;
  validationDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentDoc {
  _id?: any;
  transactionId: string;
  orderId: string;
  buyerId: string;
  buyerEmail: string;
  gateway: "stripe" | "sslcommerz";
  stripeSessionId?: string;
  paymentIntentId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  validationDetails?: {
    mode?: string;
    paymentStatus?: string;
    currency?: string;
    amountTotal?: number;
    verifiedVia?: string;
    valId?: string;
    bankTranId?: string;
    cardType?: string;
  };
  validationDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewDoc {
  _id?: any;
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
  moderatedAt?: Date;
  moderatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string;
  role: UserRole;
  status: AccountStatus;
  sellerVerified?: boolean;
}
