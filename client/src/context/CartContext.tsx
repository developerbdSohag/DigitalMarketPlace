"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getEffectivePrice } from "@/lib/utils";
import type { Product } from "@/types";

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  thumbnail: string;
  category: string;
  fileType: string;
  fileSize: string;
  sellerId: string;
  sellerName: string;
  price: number;
  discountPrice?: number | null;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  loading: boolean;
  addItem: (product: Product) => boolean;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  hasItem: (productId: string) => boolean;
}

const LEGACY_CART_KEY = "pm_cart_items";
const getUserCartKey = (userId: string) => `pm_cart_items_${userId}`;

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartLoading, setCartLoading] = useState(false);
  const activeUserIdRef = useRef<string | null>(null);

  // Immediately remove the old global shared cart key so stale items never leak across accounts
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_CART_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load cart strictly scoped to the currently authenticated user; clear immediately on logout
  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id || null;
    activeUserIdRef.current = currentUserId;

    if (!currentUserId) {
      // Logged out -> cart MUST be completely empty so no previous user's items appear
      setItems([]);
      setCartLoading(false);
      return;
    }

    let cancelled = false;
    setCartLoading(true);

    // 1. Hydrate fast from this specific user's local cache (never another user's!)
    let cachedItems: CartItem[] = [];
    try {
      const raw = window.localStorage.getItem(getUserCartKey(currentUserId));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) cachedItems = parsed;
      }
    } catch {
      // ignore parse errors
    }
    setItems(cachedItems);

    // 2. Sync authoritative private cart from MongoDB
    apiRequest<{ success: boolean; data: CartItem[] }>("/api/v1/users/me/cart")
      .then((res) => {
        if (cancelled || activeUserIdRef.current !== currentUserId) return;
        const serverItems = Array.isArray(res.data) ? res.data : [];
        // If server cart has items, prefer server as source of truth; if server is empty and user had cached items, sync up once
        if (serverItems.length > 0 || cachedItems.length === 0) {
          setItems(serverItems);
          try {
            window.localStorage.setItem(
              getUserCartKey(currentUserId),
              JSON.stringify(serverItems)
            );
          } catch {
            // ignore
          }
        } else {
          apiRequest<{ data: CartItem[] }>("/api/v1/users/me/cart", {
            method: "PUT",
            body: JSON.stringify({ productIds: cachedItems.map((i) => i.productId) }),
          })
            .then((syncRes) => {
              if (cancelled || activeUserIdRef.current !== currentUserId) return;
              const synced = Array.isArray(syncRes.data) ? syncRes.data : [];
              setItems(synced);
              try {
                window.localStorage.setItem(
                  getUserCartKey(currentUserId),
                  JSON.stringify(synced)
                );
              } catch {
                // ignore
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        // Keep this user's own cached items if offline/transient error
      })
      .finally(() => {
        if (!cancelled) setCartLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, authLoading]);

  const persistCart = useCallback((userId: string, nextItems: CartItem[]) => {
    try {
      window.localStorage.setItem(getUserCartKey(userId), JSON.stringify(nextItems));
    } catch {
      // ignore storage errors
    }
    apiRequest("/api/v1/users/me/cart", {
      method: "PUT",
      body: JSON.stringify({ productIds: nextItems.map((i) => i.productId) }),
    }).catch(() => {
      // Fail silently; local user-scoped cache remains intact until next sync
    });
  }, []);

  const addItem = useCallback(
    (product: Product) => {
      if (!user?.id) {
        toast.info("Please sign in to add products to your cart.");
        return false;
      }

      const id = product.id || product._id || "";
      let added = false;
      setItems((prev) => {
        if (prev.some((i) => i.productId === id)) {
          toast.info("This digital asset is already in your cart.");
          return prev;
        }
        added = true;
        const next: CartItem[] = [
          ...prev,
          {
            productId: id,
            name: product.name,
            slug: product.slug,
            thumbnail: product.thumbnail,
            category: product.categoryName || product.category,
            fileType: product.fileType,
            fileSize: product.fileSize,
            sellerId: product.sellerId,
            sellerName: product.sellerName,
            price: product.price,
            discountPrice: product.discountPrice,
          },
        ];
        persistCart(user.id, next);
        toast.success(`Added "${product.name}" to your cart.`);
        return next;
      });
      return added;
    },
    [user?.id, persistCart]
  );

  const removeItem = useCallback(
    (productId: string) => {
      if (!user?.id) {
        setItems([]);
        return;
      }
      setItems((prev) => {
        const next = prev.filter((i) => i.productId !== productId);
        persistCart(user.id, next);
        return next;
      });
      toast.success("Removed from cart.");
    },
    [user?.id, persistCart]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    if (!user?.id) return;
    try {
      window.localStorage.removeItem(getUserCartKey(user.id));
    } catch {
      // ignore
    }
    apiRequest("/api/v1/users/me/cart", { method: "DELETE" }).catch(() => {});
  }, [user?.id]);

  const hasItem = useCallback(
    (productId: string) => Boolean(user?.id) && items.some((i) => i.productId === productId),
    [user?.id, items]
  );

  const subtotal = useMemo(
    () =>
      Math.round(
        items.reduce((sum, i) => sum + getEffectivePrice(i.price, i.discountPrice), 0) * 100
      ) / 100,
    [items]
  );

  const visibleItems = user?.id ? items : [];

  return (
    <CartContext.Provider
      value={{
        items: visibleItems,
        count: visibleItems.length,
        subtotal: user?.id ? subtotal : 0,
        loading: cartLoading,
        addItem,
        removeItem,
        clearCart,
        hasItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
