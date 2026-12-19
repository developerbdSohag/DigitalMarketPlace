"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingBag,
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  Sparkles,
  User,
  GitCompare,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useCompare } from "@/context/CompareContext";
import { cn, getDashboardPath } from "@/lib/utils";

interface NavbarProps {
  onOpenAi?: () => void;
}

export function Navbar({ onOpenAi }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, loading, logout } = useAuth();
  const { count: cartCount } = useCart();
  const { items: compareItems } = useCompare();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/explore", label: "Explore Products" },
    { href: "/become-a-seller", label: "Become a Seller" },
  ];

  const dashboardHref = getDashboardPath(user?.role);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-all duration-200",
        scrolled
          ? "border-line bg-surface/92 backdrop-blur-md shadow-[0_1px_12px_rgba(15,23,42,0.05)]"
          : "border-transparent bg-canvas/90 backdrop-blur-sm"
      )}
    >
      <div className="pm-container flex h-16 items-center justify-between gap-4">
        <Logo size="md" />

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-surface-subtle text-ink"
                    : "text-ink-muted hover:bg-surface-subtle/70 hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}
          {onOpenAi && (
            <button
              type="button"
              onClick={onOpenAi}
              className="ml-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-blue-100"
            >
              <Sparkles size={13} />
              AI Finder
            </button>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {compareItems.length > 0 && (
            <Link
              href="/compare"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:border-ink/30 hover:text-ink"
              title="Compare products"
            >
              <GitCompare size={16} />
              <span className="absolute -top-1.5 -right-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">
                {compareItems.length}
              </span>
            </Link>
          )}

          <Link
            href="/checkout"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:border-ink/30 hover:text-ink"
            title="Shopping Cart & Checkout"
          >
            <ShoppingBag size={16} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-surface-subtle" />
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <Link
                href={dashboardHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-semibold text-white transition-colors hover:bg-accent"
              >
                <LayoutDashboard size={14} />
                Dashboard
              </Link>
              <Link
                href="/profile"
                className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface"
                title={`${user.name} (${user.role})`}
              >
                {user.photoURL || user.image ? (
                  <img
                    src={user.photoURL || user.image}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User size={16} className="text-ink-muted" />
                )}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-muted transition-colors hover:border-danger/40 hover:text-danger"
                title="Sign out"
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-lg bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-accent"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile toggle */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/checkout"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink"
          >
            <ShoppingBag size={16} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-line bg-surface md:hidden">
          <div className="pm-container flex flex-col gap-1 py-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium",
                  pathname === link.href ? "bg-surface-subtle text-ink" : "text-ink-muted"
                )}
              >
                {link.label}
              </Link>
            ))}
            {onOpenAi && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAi();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-lg bg-accent-soft px-3 py-2.5 text-left text-sm font-semibold text-accent"
              >
                <Sparkles size={15} />
                AI Product Finder
              </button>
            )}
            <div className="my-2 border-t border-line" />
            {isAuthenticated && user ? (
              <>
                <Link
                  href={dashboardHref}
                  className="flex items-center gap-2 rounded-lg bg-ink px-3.5 py-2.5 text-sm font-semibold text-white"
                >
                  <LayoutDashboard size={15} />
                  Dashboard ({user.role})
                </Link>
                <Link
                  href="/profile"
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink"
                >
                  <User size={15} />
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-danger"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  className="flex h-10 items-center justify-center rounded-lg border border-line-strong text-sm font-semibold text-ink"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="flex h-10 items-center justify-center rounded-lg bg-ink text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
