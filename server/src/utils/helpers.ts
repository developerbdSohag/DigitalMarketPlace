import { ObjectId } from "mongodb";
import crypto from "crypto";

export function toObjectId(id: string): ObjectId | null {
  if (!id || typeof id !== "string") return null;
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function generateStorageKey(fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
  const rand = crypto.randomBytes(12).toString("hex");
  return `pm_asset_${Date.now()}_${rand}_${safeName}`;
}

export function generateOrderId(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `PM-${datePart}-${rand}`;
}

export function roundMoney(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function sanitizeUser(user: any) {
  if (!user) return null;
  const {
    password,
    __v,
    ...rest
  } = user;
  const id = rest.id || rest._id?.toString();
  return {
    ...rest,
    id,
    _id: id,
    role: rest.role || "buyer",
    status: rest.status || "active",
    image: rest.image || rest.photoURL || "",
    photoURL: rest.photoURL || rest.image || "",
    wishlist: Array.isArray(rest.wishlist) ? rest.wishlist : [],
    sellerVerified: Boolean(rest.sellerVerified || rest.sellerVerification?.status === "verified"),
  };
}
