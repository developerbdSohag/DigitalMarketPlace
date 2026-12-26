"use client";

import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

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
  const roleLabel = role === "admin" ? "Admin Console" : role === "seller" ? "Creator Studio" : "Buyer Hub";

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-line px-5">
        <Logo size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="cursor-pointer rounded-lg p-1 text-ink-muted lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* Role label */}
      <div className="px-5 pt-5 pb-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-accent">
          <ShieldCheck size={13} />
          {roleLabel}
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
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
                "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-all",
                active
                  ? "pm-neu-btn-active"
                  : "text-ink-muted hover:bg-surface-subtle hover:text-violet-600 dark:hover:text-violet-400"
              )}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile + Logout */}
      <div className="border-t border-line p-4 space-y-3">
        <div className="flex items-center gap-3 rounded-xl bg-canvas p-2.5">
          <img
            src={
              user.photoURL ||
              user.image ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=1D4ED8&color=fff`
            }
            alt={user.name}
            className="h-9 w-9 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-ink">{user.name}</p>
            <p className="truncate text-[11px] text-ink-muted">{user.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <ArrowLeft size={13} /> Store
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-line bg-surface text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-surface lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 h-full w-68 bg-surface shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface/92 px-4 backdrop-blur-md sm:px-8">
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
            {action}
            <ThemeToggle />
            <Badge tone="accent" className="hidden uppercase sm:inline-flex">
              {user.role}
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
