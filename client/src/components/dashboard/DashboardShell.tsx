"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  LogOut,
  ArrowLeft,
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Heart,
  User,
  Package,
  PlusCircle,
  DollarSign,
  TrendingUp,
  Users,
  Store,
  CreditCard,
  Tag,
  ShieldCheck,
  Loader2,
  ShoppingCart,
  Sparkles,
  Activity,
  Compass,
  ExternalLink,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

const DashboardRoleContext = createContext<UserRole>("buyer");
export function useDashboardRole() {
  return useContext(DashboardRoleContext);
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  buyer: [
    { href: "/dashboard/buyer", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/buyer/purchases", label: "My Purchases", icon: ShoppingBag },
    { href: "/dashboard/buyer/reviews", label: "My Reviews", icon: MessageSquare },
    { href: "/dashboard/buyer/wishlist", label: "Wishlist", icon: Heart },
    { href: "/dashboard/buyer/profile", label: "Profile", icon: User },
  ],
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/seller/products", label: "My Products", icon: Package },
    { href: "/dashboard/seller/products/add", label: "Add Product", icon: PlusCircle },
    { href: "/dashboard/seller/sales", label: "Sales", icon: TrendingUp },
    { href: "/dashboard/seller/earnings", label: "Earnings", icon: DollarSign },
    { href: "/dashboard/seller/reviews", label: "Reviews", icon: MessageSquare },
    { href: "/dashboard/seller/profile", label: "Seller Profile", icon: User },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/admin/users", label: "Users", icon: Users },
    { href: "/dashboard/admin/sellers", label: "Seller Applications", icon: Store },
    { href: "/dashboard/admin/products", label: "Products", icon: Package },
    { href: "/dashboard/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/dashboard/admin/carts", label: "Saved Carts", icon: ShoppingCart },
    { href: "/dashboard/admin/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: MessageSquare },
    { href: "/dashboard/admin/coupons", label: "Coupons", icon: Tag },
  ],
};

interface RoleTheme {
  label: string;
  tagline: string;
  canvasBg: string;
  topAccentBar: string;
  sidebarBg: string;
  sidebarBorder: string;
  sidebarTextMuted: string;
  sidebarIsAlwaysDark: boolean;
  navRadius: string;
  navActive: string;
  navInactive: string;
  avatarRadius: string;
  headerBg: string;
  badgeClass: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const ROLE_THEMES: Record<UserRole, RoleTheme> = {
  admin: {
    label: "Command Center",
    tagline: "PLATFORM GOVERNANCE",
    canvasBg:
      "bg-canvas bg-[radial-gradient(rgba(124,58,237,0.06)_1px,transparent_1px)] [background-size:22px_22px] dark:bg-[radial-gradient(rgba(139,92,246,0.12)_1px,transparent_1px)]",
    topAccentBar: "bg-gradient-to-r from-violet-600 via-indigo-500 to-fuchsia-500",
    sidebarBg: "bg-[#0b0f1a]",
    sidebarBorder: "border-violet-500/20",
    sidebarTextMuted: "text-slate-400",
    sidebarIsAlwaysDark: true,
    navRadius: "rounded-lg",
    navActive:
      "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-[0_6px_18px_-4px_rgba(124,58,237,0.55)] ring-1 ring-violet-400/30",
    navInactive: "text-slate-300 hover:bg-white/6 hover:text-violet-300",
    avatarRadius: "rounded-lg",
    headerBg: "bg-surface/92 border-violet-500/15",
    badgeClass:
      "border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300",
    icon: ShieldCheck,
  },
  seller: {
    label: "Creator Studio",
    tagline: "MAKER WORKSPACE",
    canvasBg:
      "bg-canvas bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.08),transparent_48%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.12),transparent_45%)]",
    topAccentBar: "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500",
    sidebarBg: "bg-[#f4fbf8] dark:bg-[#0d1917]",
    sidebarBorder: "border-emerald-200/80 dark:border-emerald-500/20",
    sidebarTextMuted: "text-emerald-900/60 dark:text-emerald-200/60",
    sidebarIsAlwaysDark: false,
    navRadius: "rounded-xl",
    navActive:
      "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_8px_18px_-6px_rgba(5,150,105,0.5)]",
    navInactive:
      "text-ink-muted hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300",
    avatarRadius: "rounded-2xl",
    headerBg: "bg-surface/90 border-emerald-500/15",
    badgeClass:
      "border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    icon: Sparkles,
  },
  buyer: {
    label: "My Library Hub",
    tagline: "PERSONAL COLLECTION",
    canvasBg:
      "bg-canvas bg-[radial-gradient(ellipse_at_top_left,rgba(14,165,233,0.10),transparent_52%)] dark:bg-[radial-gradient(ellipse_at_top_left,rgba(56,189,248,0.12),transparent_48%)]",
    topAccentBar: "bg-gradient-to-r from-sky-400 via-blue-500 to-cyan-400",
    sidebarBg: "bg-[#f4f9ff] dark:bg-[#0d1626]",
    sidebarBorder: "border-sky-200/80 dark:border-sky-500/20",
    sidebarTextMuted: "text-sky-900/60 dark:text-sky-200/60",
    sidebarIsAlwaysDark: false,
    navRadius: "rounded-full",
    navActive:
      "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-[0_8px_18px_-6px_rgba(14,165,233,0.5)]",
    navInactive:
      "text-ink-muted hover:bg-sky-500/10 hover:text-sky-700 dark:hover:text-sky-300",
    avatarRadius: "rounded-full",
    headerBg: "bg-surface/90 border-sky-500/15",
    badgeClass:
      "border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    icon: Compass,
  },
};

interface DashboardShellProps {
  role: UserRole;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({ role, title, subtitle, action, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const theme = ROLE_THEMES[role];
  const RoleIcon = theme.icon;
  const isOverview = pathname === `/dashboard/${role}`;

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role !== role) {
      router.replace("/unauthorized");
    }
  }, [loading, user, role, pathname, router]);

  // Never flash login redirect while auth state is hydrating from server on reload
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas">
        <Loader2 size={28} className="animate-spin text-accent" />
        <p className="text-sm font-medium text-ink-muted">Loading workspace...</p>
      </div>
    );
  }

  if (!user || user.role !== role) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas">
        <Loader2 size={28} className="animate-spin text-accent" />
        <p className="text-sm font-medium text-ink-muted">Verifying access...</p>
      </div>
    );
  }

  const navItems = ROLE_NAV[role];
  const firstName = (user.name || "Friend").split(" ")[0];

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Top thin signature accent bar */}
      <div className={cn("h-1 w-full shrink-0", theme.topAccentBar)} />

      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 items-center justify-between border-b px-5",
          theme.sidebarIsAlwaysDark ? "border-white/10" : theme.sidebarBorder
        )}
      >
        <Logo size="sm" dark={theme.sidebarIsAlwaysDark} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className={cn(
            "cursor-pointer rounded-lg p-1 lg:hidden",
            theme.sidebarIsAlwaysDark ? "text-slate-300" : "text-ink-muted"
          )}
        >
          <X size={18} />
        </button>
      </div>

      {/* Role-Specific Sidebar Signature Widget */}
      <div className="px-4 pt-4 pb-2">
        {role === "admin" && (
          <div className="rounded-lg border border-violet-500/25 bg-violet-500/10 p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-violet-300">
                <ShieldCheck size={12} /> {theme.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </span>
            </div>
            <p className="mt-1 font-mono text-[10px] text-slate-400">
              RBAC · Audit · Telemetry
            </p>
          </div>
        )}

        {role === "seller" && (
          <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 p-3.5 text-white shadow-md">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-100">
                <Sparkles size={12} /> {theme.label}
              </span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[10px] font-bold">
                90% Share
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-emerald-50/90">
              Publish digital assets & track verified earnings.
            </p>
            <Link
              href="/dashboard/seller/products/add"
              className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl bg-white text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
            >
              <PlusCircle size={13} /> New Product
            </Link>
          </div>
        )}

        {role === "buyer" && (
          <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-500/12 to-blue-500/8 p-3.5 dark:border-sky-500/25">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
              <Compass size={12} /> {theme.label}
            </span>
            <p className="mt-1 text-xs font-bold text-ink">Hi, {firstName}!</p>
            <Link
              href="/explore"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:underline dark:text-sky-300"
            >
              Discover new assets →
            </Link>
          </div>
        )}
      </div>

      {/* Navigation Label */}
      <div className="px-5 pt-3 pb-1.5">
        <span
          className={cn(
            "text-[10px] font-bold uppercase tracking-widest",
            role === "admin" && "font-mono text-slate-500",
            role === "seller" && theme.sidebarTextMuted,
            role === "buyer" && theme.sidebarTextMuted
          )}
        >
          {role === "admin" ? "// Navigation" : role === "seller" ? "Studio Menu" : "Your Space"}
        </span>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === `/dashboard/${role}`
              ? pathname === item.href
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold transition-all",
                theme.navRadius,
                active ? theme.navActive : theme.navInactive
              )}
            >
              <Icon size={16} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile + Actions */}
      <div
        className={cn(
          "space-y-3 border-t p-4",
          theme.sidebarIsAlwaysDark ? "border-white/10" : theme.sidebarBorder
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 p-2.5",
            theme.navRadius,
            theme.sidebarIsAlwaysDark
              ? "border border-white/10 bg-white/5"
              : "border border-line/70 bg-surface"
          )}
        >
          <img
            src={
              user.photoURL ||
              user.image ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=${
                role === "admin" ? "7C3AED" : role === "seller" ? "059669" : "0284C7"
              }&color=fff`
            }
            alt={user.name}
            className={cn("h-9 w-9 shrink-0 object-cover", theme.avatarRadius)}
          />
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "truncate text-xs font-bold",
                theme.sidebarIsAlwaysDark ? "text-white" : "text-ink"
              )}
            >
              {user.name}
            </p>
            <p
              className={cn(
                "truncate text-[11px]",
                theme.sidebarIsAlwaysDark ? "text-slate-400" : "text-ink-muted"
              )}
            >
              {user.email}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={role === "seller" ? `/sellers/${user.id}` : "/"}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1 border text-xs font-semibold transition",
              theme.navRadius,
              theme.sidebarIsAlwaysDark
                ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                : "border-line bg-surface text-ink hover:bg-surface-subtle"
            )}
          >
            {role === "seller" ? (
              <>
                <ExternalLink size={12} /> Shop
              </>
            ) : (
              <>
                <ArrowLeft size={13} /> Store
              </>
            )}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "inline-flex h-9 cursor-pointer items-center justify-center gap-1 border text-xs font-semibold transition",
              theme.navRadius,
              theme.sidebarIsAlwaysDark
                ? "border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                : "border-line bg-surface text-danger hover:bg-danger-soft"
            )}
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <DashboardRoleContext.Provider value={role}>
      <div className={cn("flex min-h-screen", theme.canvasBg)}>
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 border-r lg:block",
            role === "admin" ? "w-66" : role === "seller" ? "w-64" : "w-60",
            theme.sidebarBg,
            theme.sidebarBorder
          )}
        >
          {sidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
            />
            <aside className={cn("relative z-10 h-full w-68 shadow-2xl", theme.sidebarBg)}>
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Role accent hairline at top of header */}
          <div className={cn("h-1 w-full", theme.topAccentBar)} />

          <header
            className={cn(
              "sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b px-4 backdrop-blur-md sm:px-8",
              theme.headerBg
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu size={18} />
              </button>
              <div className="min-w-0">
                <h1 className="font-heading truncate text-base font-bold text-ink sm:text-lg">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden truncate text-xs text-ink-muted sm:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {role === "admin" && (
                <span className="hidden items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-300 md:inline-flex">
                  <Activity size={12} /> System OK
                </span>
              )}
              {action}
              <ThemeToggle />
              <span
                className={cn(
                  "hidden items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider sm:inline-flex",
                  theme.navRadius,
                  theme.badgeClass
                )}
              >
                <RoleIcon size={12} />
                {user.role}
              </span>
            </div>
          </header>

          {/* Buyer gets a distinctive horizontal pill quick-tab bar */}
          {role === "buyer" && (
            <div className="hidden border-b border-sky-200/60 bg-surface/60 px-8 py-2.5 backdrop-blur-sm dark:border-sky-500/15 md:block">
              <div className="flex items-center gap-2 overflow-x-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/dashboard/buyer"
                      ? pathname === item.href
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                        active
                          ? "bg-sky-500 text-white shadow-sm"
                          : "border border-line bg-surface text-ink-muted hover:border-sky-400/50 hover:text-sky-600 dark:hover:text-sky-300"
                      )}
                    >
                      <Icon size={13} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-8">
            {/* Distinct Role Signature Banner on Overview Pages */}
            {isOverview && role === "admin" && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-violet-500/25 bg-gradient-to-r from-[#14122b] via-[#1c163a] to-[#0f172a] p-5 text-white shadow-lg">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-violet-300">
                    <ShieldCheck size={13} /> Admin Command Console · Live Aggregation
                  </span>
                  <h2 className="font-heading mt-1 text-xl font-extrabold tracking-tight">
                    Platform Governance & Telemetry
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Monitor revenue, approve creators & products, inspect saved carts, and manage platform safety.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/dashboard/admin/products"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 text-xs font-semibold text-white transition hover:bg-violet-500"
                  >
                    <Package size={14} /> Review Queue
                  </Link>
                  <Link
                    href="/dashboard/admin/users"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    <Users size={14} /> Users
                  </Link>
                </div>
              </div>
            )}

            {isOverview && role === "seller" && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-400/30 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-lg">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50">
                    <Sparkles size={12} /> Creator Studio · 90% Revenue Share
                  </span>
                  <h2 className="font-heading mt-2 text-xl font-extrabold tracking-tight">
                    Welcome back, {firstName} — build & sell your best work.
                  </h2>
                  <p className="mt-0.5 text-xs text-emerald-50/90">
                    Track real-time sales, manage your approved catalog, and grow your creator brand.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/dashboard/seller/products/add"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
                  >
                    <PlusCircle size={14} /> Add Product
                  </Link>
                  <Link
                    href={`/sellers/${user.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    <ExternalLink size={13} /> Public Store
                  </Link>
                </div>
              </div>
            )}

            {isOverview && role === "buyer" && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-sky-200/80 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 p-6 text-white shadow-lg dark:border-sky-400/25">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-50">
                    <Compass size={12} /> Personal Digital Library
                  </span>
                  <h2 className="font-heading mt-2 text-xl font-extrabold tracking-tight">
                    Good to see you, {firstName}!
                  </h2>
                  <p className="mt-0.5 text-xs text-sky-50/90">
                    Access your purchased downloads anytime, manage your wishlist, and share verified reviews.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/explore"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-blue-700 shadow-sm transition hover:bg-sky-50"
                  >
                    <Compass size={14} /> Explore Assets
                  </Link>
                  <Link
                    href="/dashboard/buyer/purchases"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/30 bg-white/12 px-4 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    <ShoppingBag size={13} /> My Purchases
                  </Link>
                </div>
              </div>
            )}

            {children}
          </main>
        </div>
      </div>
    </DashboardRoleContext.Provider>
  );
}
