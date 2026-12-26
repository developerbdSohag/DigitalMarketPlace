"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { authClient, fetchJwtToken, getStoredToken, setStoredToken } from "@/lib/auth-client";
import { apiRequest } from "@/lib/api";
import type { UserProfile } from "@/types";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const existingToken = getStoredToken();
      if (!existingToken) {
        // Attempt Better Auth session check in case HTTP-only cookie is active (e.g., OAuth redirect)
        const sessionRes = await authClient.getSession();
        if (sessionRes?.data?.session?.token) {
          setStoredToken(sessionRes.data.session.token);
        } else if (!sessionRes?.data?.user) {
          setUser(null);
          return null;
        }
      }

      const res = await apiRequest<{ success: boolean; data: UserProfile }>("/api/v1/users/me");
      if (res?.data) {
        setUser(res.data);
        // Also upgrade opaque token to signed EdDSA JWT asynchronously if missing dots
        const tok = getStoredToken();
        if (!tok || tok.split(".").length !== 3) {
          fetchJwtToken().catch(() => {});
        }
        return res.data;
      }
      setUser(null);
      return null;
    } catch (err: any) {
      if (err?.status === 401 || err?.code === "ACCOUNT_BLOCKED") {
        setStoredToken(null);
        setUser(null);
        if (err?.code === "ACCOUNT_BLOCKED") {
          toast.error("Your account has been suspended by an administrator.");
        }
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await refreshUser();
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await authClient.signOut();
    } catch {
      // ignore network error on signout
    } finally {
      setStoredToken(null);
      try {
        window.localStorage.removeItem("pm_cart_items");
      } catch {
        // ignore storage errors
      }
      setUser(null);
      toast.success("Signed out successfully.");
    }
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => Boolean(user?.wishlist?.includes(productId)),
    [user]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        toast.info("Please log in to save products to your wishlist.");
        return;
      }
      const already = user.wishlist?.includes(productId);
      try {
        const res = await apiRequest<{ data: { wishlist: string[] } }>(
          `/api/v1/users/me/wishlist/${productId}`,
          { method: already ? "DELETE" : "POST" }
        );
        setUser((prev) => (prev ? { ...prev, wishlist: res.data.wishlist } : prev));
        toast.success(already ? "Removed from wishlist." : "Saved to wishlist.");
      } catch (err: any) {
        toast.error(err.message || "Could not update wishlist.");
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        refreshUser,
        logout,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
