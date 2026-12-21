"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, Zap, Sparkles, Lock } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface AuthShellProps {
  badge?: string;
  headline: string;
  subcopy: string;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Better Auth + EdDSA JWT",
    desc: "MongoDB-backed sessions with verified role guards across Buyer, Seller, and Admin routes.",
  },
  {
    icon: Zap,
    title: "Instant Private Downloads",
    desc: "Licensed digital asset packages unlock immediately after verified Stripe checkout.",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Discovery",
    desc: "Describe your project in plain English and get tailored asset recommendations instantly.",
  },
];

export function AuthShell({ badge = "Secure Marketplace", headline, subcopy, children }: AuthShellProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-12">
      {/* Left Executive Brand Showcase */}
      <aside className="relative hidden overflow-hidden bg-[#0b1120] p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:p-14">
        {/* Ambient aurora glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-sky-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 -bottom-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(rgba(148,163,184,0.35) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative z-10">
          <Logo size="lg" dark />
        </div>

        <div className="relative z-10 my-10 space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300 backdrop-blur-md">
            <Lock size={12} /> {badge}
          </span>

          <h1 className="font-heading text-3xl font-extrabold leading-[1.15] tracking-tight text-white xl:text-[34px]">
            {headline}
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-slate-300">{subcopy}</p>

          <div className="space-y-3 pt-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/30 to-violet-500/30 text-sky-300 ring-1 ring-white/10">
                    <Icon size={16} />
                  </span>
                  <div>
                    <h3 className="font-heading text-sm font-bold text-white">{item.title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} PixelMart</span>
          <div className="flex items-center gap-4">
            <span className="font-mono text-emerald-400">90% Creator Share</span>
            <span className="font-mono text-amber-300">4.9 ★ Avg</span>
          </div>
        </div>
      </aside>

      {/* Right Interactive Auth Canvas */}
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-canvas pm-grid-bg lg:col-span-7">
        {/* Subtle ambient lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 h-72 w-72 rounded-full bg-sky-300/22 blur-3xl dark:bg-sky-500/12"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-violet-300/22 blur-3xl dark:bg-violet-600/12"
        />

        {/* Top Utility Bar — clean spacing, zero overlap with toasts */}
        <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <Logo size="sm" />
            </div>
            <Link
              href="/"
              className="pm-neu-btn hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold sm:inline-flex"
            >
              <ArrowLeft size={13} />
              <span>Back to Marketplace</span>
            </Link>
          </div>
          <ThemeToggle />
        </header>

        {/* Centered Card */}
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-12 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[460px] overflow-hidden rounded-3xl border border-line bg-surface/95 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.22)] backdrop-blur-xl dark:bg-[#111827]/95 dark:shadow-[0_24px_64px_-20px_rgba(0,0,0,0.75)]"
          >
            {/* Signature cobalt-to-violet accent rim */}
            <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600" />
            <div className="p-7 sm:p-9">{children}</div>
          </motion.div>

          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-accent sm:hidden"
          >
            <ArrowLeft size={13} /> Back to Marketplace Home
          </Link>
        </main>
      </div>
    </div>
  );
}
