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
  Home,
  Compass,
  Store,
  LogIn,
  UserPlus,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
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
    { href: "/", label: "Home", icon: Home },
    { href: "/explore", label: "Explore Products", icon: Compass },
    { href: "/become-a-seller", label: "Become a Seller", icon: Store },
  ];

  const dashboardHref = getDashboardPath(user?.role);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b backdrop-blur-md transition-all duration-300",
        "bg-[#eef2f7]/95 dark:bg-[#0f172a]/92",
        scrolled
          ? "border-line shadow-[0_6px_24px_-12px_rgba(15,23,42,0.18)] dark:shadow-[0_6px_24px_-10px_rgba(0,0,0,0.6)]"
          : "border-line/70"
      )}
    >
      <div className="pm-container flex h-18 items-center justify-between gap-4">
        <Logo size="md" />

        {/* Desktop Nav — sculpted neumorphic bar with unmistakable active tab */}
        <nav
          className="pm-neu-nav-tray hidden items-center gap-2 rounded-full p-1.5 md:flex"
          aria-label="Primary navigation"
        >
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap",
                  active ? "pm-neu-btn-active" : "pm-neu-btn"
                )}
              >
                <Icon size={14} className={active ? "text-white" : "opacity-80"} />
                <span>{link.label}</span>
              </Link>
            );
          })}
          {onOpenAi && (
            <button
              type="button"
              onClick={onOpenAi}
              className="pm-neu-btn-accent inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap"
            >
              <Sparkles size={13} />
              <span>AI Finder</span>
            </button>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />

          {compareItems.length > 0 && (
            <Link
              href="/compare"
              className={cn(
                "relative inline-flex h-9 w-9 items-center justify-center rounded-full",
                pathname.startsWith("/compare") ? "pm-neu-btn-active" : "pm-neu-icon-btn"
              )}
              title="Compare products"
            >
              <GitCompare size={15} />
              <span className="absolute -top-1 -right-1 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white shadow-sm">
                {compareItems.length}
              </span>
            </Link>
          )}

          <Link
            href="/checkout"
            className={cn(
              "relative inline-flex h-9 w-9 items-center justify-center rounded-full",
              pathname.startsWith("/checkout") ? "pm-neu-btn-active" : "pm-neu-icon-btn"
            )}
            title="Shopping Cart & Checkout"
          >
            <ShoppingBag size={15} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white shadow-sm">
                {cartCount}
              </span>
            )}
          </Link>

          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-full bg-surface-subtle" />
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <Link
                href={dashboardHref}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold",
                  pathname.startsWith("/dashboard") ? "pm-neu-btn-active" : "pm-neu-btn-active"
                )}
              >
                <LayoutDashboard size={14} />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/profile"
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full",
                  pathname.startsWith("/profile")
                    ? "ring-2 ring-blue-600 ring-offset-2 ring-offset-canvas"
                    : "pm-neu-icon-btn"
                )}
                title={`${user.name} (${user.role})`}
              >
                {user.photoURL || user.image ? (
                  <img
                    src={user.photoURL || user.image}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User size={15} />
                )}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="pm-neu-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold hover:!text-danger"
                title="Sign out"
              >
                <LogOut size={13} />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold",
                  pathname === "/login" ? "pm-neu-btn-active" : "pm-neu-btn"
                )}
              >
                <LogIn size={13} />
                <span>Login</span>
              </Link>
              <Link
                href="/register"
                className="pm-neu-btn-active inline-flex h-9 items-center gap-1.5 rounded-full px-4.5 text-xs font-semibold"
              >
                <UserPlus size={13} />
                <span>Register</span>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Link
            href="/checkout"
            className={cn(
              "relative inline-flex h-9 w-9 items-center justify-center rounded-full",
              pathname.startsWith("/checkout") ? "pm-neu-btn-active" : "pm-neu-icon-btn"
            )}
          >
            <ShoppingBag size={15} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="pm-neu-icon-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-line bg-[#eef2f7] dark:bg-[#0f172a] md:hidden">
          <div className="pm-container flex flex-col gap-2.5 py-4">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold",
                    active ? "pm-neu-btn-active" : "pm-neu-btn"
                  )}
                >
                  <Icon size={15} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            {onOpenAi && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAi();
                }}
                className="pm-neu-btn-accent flex cursor-pointer items-center gap-2.5 rounded-full px-4 py-2.5 text-left text-sm font-semibold"
              >
                <Sparkles size={15} />
                <span>AI Product Finder</span>
              </button>
            )}
            <div className="my-1 border-t border-line" />
            {isAuthenticated && user ? (
              <>
                <Link
                  href={dashboardHref}
                  className="pm-neu-btn-active flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"
                >
                  <LayoutDashboard size={15} />
                  <span>Dashboard ({user.role})</span>
                </Link>
                <Link
                  href="/profile"
                  className={cn(
                    "flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold",
                    pathname.startsWith("/profile") ? "pm-neu-btn-active" : "pm-neu-btn"
                  )}
                >
                  <User size={15} />
                  <span>Profile</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="pm-neu-btn flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-left text-sm font-semibold !text-danger"
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Link
                  href="/login"
                  className={cn(
                    "flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold",
                    pathname === "/login" ? "pm-neu-btn-active" : "pm-neu-btn"
                  )}
                >
                  <LogIn size={14} /> Login
                </Link>
                <Link
                  href="/register"
                  className="pm-neu-btn-active flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold"
                >
                  <UserPlus size={14} /> Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
