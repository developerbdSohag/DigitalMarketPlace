"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import type { Product } from "@/types";

interface CompareContextValue {
  items: Product[];
  toggleCompare: (product: Product) => void;
  removeCompare: (productId: string) => void;
  clearCompare: () => void;
  isComparing: (productId: string) => boolean;
}

const COMPARE_KEY = "pm_compare_items";
const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Product[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COMPARE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.slice(0, 3));
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(COMPARE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const toggleCompare = useCallback((product: Product) => {
    const id = product.id || product._id || "";
    setItems((prev) => {
      if (prev.some((p) => (p.id || p._id) === id)) {
        toast.info("Removed from comparison.");
        return prev.filter((p) => (p.id || p._id) !== id);
      }
      if (prev.length >= 3) {
        toast.warning("You can compare up to 3 products at a time.");
        return prev;
      }
      toast.success(`Added "${product.name}" to comparison.`);
      return [...prev, product];
    });
  }, []);

  const removeCompare = useCallback((productId: string) => {
    setItems((prev) => prev.filter((p) => (p.id || p._id) !== productId));
  }, []);

  const clearCompare = useCallback(() => setItems([]), []);

  const isComparing = useCallback(
    (productId: string) => items.some((p) => (p.id || p._id) === productId),
    [items]
  );

  return (
    <CompareContext.Provider
      value={{ items, toggleCompare, removeCompare, clearCompare, isComparing }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used inside CompareProvider");
  return ctx;
}
