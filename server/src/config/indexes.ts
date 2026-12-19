import { Db } from "mongodb";

let indexesEnsured = false;

export async function ensureIndexes(db: Db): Promise<void> {
  if (indexesEnsured) return;

  try {
    const users = db.collection("user");
    await Promise.all([
      users.createIndex({ email: 1 }, { unique: true, name: "idx_user_email_unique" }),
      users.createIndex({ role: 1, status: 1 }, { name: "idx_user_role_status" }),
      users.createIndex(
        { "sellerApplication.status": 1 },
        { name: "idx_user_seller_app_status", sparse: true }
      ),
      users.createIndex(
        { "sellerVerification.status": 1 },
        { name: "idx_user_seller_verification_status", sparse: true }
      ),
      users.createIndex({ createdAt: -1 }, { name: "idx_user_created_at" }),
    ]);

    const categories = db.collection("categories");
    await Promise.all([
      categories.createIndex({ slug: 1 }, { unique: true, name: "idx_category_slug_unique" }),
      categories.createIndex({ isActive: 1, isSystem: 1 }, { name: "idx_category_active" }),
    ]);

    const products = db.collection("products");
    await Promise.all([
      products.createIndex(
        {
          name: "text",
          shortDescription: "text",
          fullDescription: "text",
          tags: "text",
          sellerName: "text",
          software: "text",
        },
        {
          name: "idx_product_text_search",
          weights: { name: 10, tags: 6, software: 5, sellerName: 4, shortDescription: 3, fullDescription: 1 },
        }
      ),
      products.createIndex({ slug: 1 }, { unique: true, name: "idx_product_slug_unique" }),
      products.createIndex({ status: 1, category: 1, createdAt: -1 }, { name: "idx_product_status_cat_created" }),
      products.createIndex({ status: 1, totalSales: -1 }, { name: "idx_product_status_sales" }),
      products.createIndex({ status: 1, price: 1 }, { name: "idx_product_status_price" }),
      products.createIndex({ status: 1, averageRating: -1 }, { name: "idx_product_status_rating" }),
      products.createIndex({ status: 1, fileType: 1 }, { name: "idx_product_status_filetype" }),
      products.createIndex({ sellerId: 1, status: 1, createdAt: -1 }, { name: "idx_product_seller_status" }),
    ]);

    const orders = db.collection("orders");
    await Promise.all([
      orders.createIndex({ orderId: 1 }, { unique: true, name: "idx_order_id_unique" }),
      orders.createIndex({ buyerId: 1, createdAt: -1 }, { name: "idx_order_buyer_created" }),
      orders.createIndex(
        { "items.sellerId": 1, paymentStatus: 1, createdAt: -1 },
        { name: "idx_order_seller_paid_created" }
      ),
      orders.createIndex({ paymentStatus: 1, orderStatus: 1, createdAt: -1 }, { name: "idx_order_status_created" }),
      orders.createIndex({ buyerEmail: 1 }, { name: "idx_order_buyer_email" }),
      orders.createIndex({ stripeSessionId: 1 }, { sparse: true, name: "idx_order_stripe_session" }),
    ]);

    const payments = db.collection("payments");
    await Promise.all([
      payments.createIndex({ transactionId: 1 }, { unique: true, name: "idx_payment_tx_unique" }),
      payments.createIndex({ orderId: 1 }, { name: "idx_payment_order_id" }),
      payments.createIndex({ buyerId: 1, createdAt: -1 }, { name: "idx_payment_buyer_created" }),
      payments.createIndex({ status: 1, createdAt: -1 }, { name: "idx_payment_status_created" }),
      payments.createIndex({ stripeSessionId: 1 }, { sparse: true, name: "idx_payment_stripe_session" }),
    ]);

    const reviews = db.collection("reviews");
    await Promise.all([
      reviews.createIndex(
        { productId: 1, buyerId: 1 },
        { unique: true, name: "idx_review_product_buyer_unique" }
      ),
      reviews.createIndex({ productId: 1, status: 1, createdAt: -1 }, { name: "idx_review_product_status" }),
      reviews.createIndex({ sellerId: 1, status: 1, rating: 1 }, { name: "idx_review_seller_status_rating" }),
      reviews.createIndex({ buyerId: 1, createdAt: -1 }, { name: "idx_review_buyer_created" }),
    ]);

    indexesEnsured = true;
  } catch (err) {
    console.warn("[DB] Warning creating indexes:", (err as Error).message);
  }
}
