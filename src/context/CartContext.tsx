"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { toast } from "sonner";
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
  addItem: (product: Product) => boolean;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  hasItem: (productId: string) => boolean;
}

const CART_KEY = "pm_cart_items";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore parse errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated]);

  const addItem = useCallback((product: Product) => {
    const id = product.id || product._id || "";
    let added = false;
    setItems((prev) => {
      if (prev.some((i) => i.productId === id)) {
        toast.info("This digital asset is already in your cart.");
        return prev;
      }
      added = true;
      toast.success(`Added "${product.name}" to your cart.`);
      return [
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
    });
    return added;
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
    toast.success("Removed from cart.");
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const hasItem = useCallback(
    (productId: string) => items.some((i) => i.productId === productId),
    [items]
  );

  const subtotal = useMemo(
    () =>
      Math.round(
        items.reduce((sum, i) => sum + getEffectivePrice(i.price, i.discountPrice), 0) * 100
      ) / 100,
    [items]
  );

  return (
    <CartContext.Provider
      value={{ items, count: items.length, subtotal, addItem, removeItem, clearCart, hasItem }}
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
