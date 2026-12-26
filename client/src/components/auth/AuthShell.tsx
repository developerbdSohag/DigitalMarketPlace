"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, Zap, Sparkles, Lock, Pause, Play } from "lucide-react";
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
    desc: "Licensed digital asset packages unlock immediately after verified SSLCommerz / Stripe checkout.",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Discovery",
    desc: "Describe your project in plain English and get tailored asset recommendations instantly.",
  },
];

export function AuthShell({
  badge = "Secure Marketplace",
  headline,
  subcopy,
  children,
}: AuthShellProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  const togglePlayback = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0b1120]">
      {/* Full-bleed Ambient Background Video (Login & Register) */}
      <video
        ref={videoRef}
        src="/videos/auth-bg.mp4"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover"
      />

      {/* Cinematic theme-aware scrim so the video shines through with razor-sharp contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-br from-slate-950/65 via-slate-950/45 to-indigo-950/65 dark:from-slate-950/70 dark:via-slate-950/52 dark:to-indigo-950/72"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(56,189,248,0.18),transparent_45%),radial-gradient(circle_at_82%_78%,rgba(139,92,246,0.22),transparent_48%)]"
      />

      {/* Foreground Content Grid */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Clean Top Navigation Bar */}
        <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-4">
            <Logo size="md" dark />
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-all hover:border-white/40 hover:bg-white/20 sm:inline-flex"
            >
              <ArrowLeft size={13} />
              <span>Back to Marketplace</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlayback}
              title={paused ? "Play background video" : "Pause background video"}
              aria-label={paused ? "Play background video" : "Pause background video"}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all hover:border-white/40 hover:bg-white/20"
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <ThemeToggle />
          </div>
        </header>

        {/* Main Split Layout */}
        <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-10 px-4 pt-2 pb-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
          {/* Left Executive Brand Showcase */}
          <aside className="hidden flex-col justify-between text-white lg:col-span-6 lg:flex">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/35 bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
                <Lock size={12} /> {badge}
              </span>

              <h1 className="font-heading text-4xl font-extrabold leading-[1.12] tracking-tight text-white drop-shadow-sm xl:text-[44px]">
                {headline}
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-slate-200/95 sm:text-[15px]">
                {subcopy}
              </p>

              <div className="space-y-3 pt-2">
                {HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-3.5 rounded-2xl border border-white/15 bg-slate-950/38 p-4 shadow-lg backdrop-blur-md transition-colors hover:border-white/25 hover:bg-slate-950/50"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/35 to-violet-500/35 text-sky-200 ring-1 ring-white/15">
                        <Icon size={16} />
                      </span>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-white">{item.title}</h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-200/85">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-slate-200/80">
              <span>© {new Date().getFullYear()} PixelMart</span>
              <div className="flex items-center gap-4">
                <span className="font-mono font-semibold text-emerald-300">90% Creator Share</span>
                <span className="font-mono font-semibold text-amber-300">4.9 ★ Avg</span>
              </div>
            </div>
          </aside>

          {/* Right Frosted Glass Auth Card */}
          <main className="flex flex-col items-center justify-center lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[460px] overflow-hidden rounded-3xl border border-white/25 bg-surface/88 shadow-[0_28px_70px_-20px_rgba(0,0,0,0.65)] backdrop-blur-2xl dark:border-white/15 dark:bg-[#0f172a]/76"
            >
              {/* Signature cobalt-to-violet accent rim */}
              <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-blue-600 to-violet-600" />
              <div className="p-7 sm:p-9">{children}</div>
            </motion.div>

            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md sm:hidden"
            >
              <ArrowLeft size={13} /> Back to Marketplace Home
            </Link>
          </main>
        </div>
      </div>
    </div>
  );
}
