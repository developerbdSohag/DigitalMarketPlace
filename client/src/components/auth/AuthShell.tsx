"use client";

import React, { useEffect, useRef } from "react";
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
    desc: "Licensed digital asset packages unlock immediately after verified SSLCommerz / Stripe checkout.",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Discovery",
    desc: "Describe your project in plain English and get tailored asset recommendations instantly.",
  },
];

// Deterministic GPU-accelerated snowflake positions (prevents hydration mismatch)
const AMBIENT_FLAKES = [
  { left: "4%", size: 4, duration: 11, delay: -1.5, blur: 0 },
  { left: "10%", size: 6, duration: 14, delay: -6.2, blur: 0.6 },
  { left: "16%", size: 3, duration: 10, delay: -3.0, blur: 0 },
  { left: "23%", size: 5, duration: 15, delay: -8.4, blur: 0.4 },
  { left: "29%", size: 4, duration: 12, delay: -2.1, blur: 0 },
  { left: "36%", size: 7, duration: 16, delay: -11.0, blur: 1 },
  { left: "43%", size: 3, duration: 9.5, delay: -4.7, blur: 0 },
  { left: "51%", size: 5, duration: 13.5, delay: -7.3, blur: 0.4 },
  { left: "58%", size: 6, duration: 14.8, delay: -2.8, blur: 0.6 },
  { left: "64%", size: 4, duration: 10.6, delay: -9.1, blur: 0 },
  { left: "70%", size: 5, duration: 12.8, delay: -5.4, blur: 0.3 },
  { left: "76%", size: 3, duration: 11.4, delay: -0.9, blur: 0 },
  { left: "82%", size: 7, duration: 15.6, delay: -12.2, blur: 1 },
  { left: "88%", size: 4, duration: 10.2, delay: -3.6, blur: 0 },
  { left: "93%", size: 5, duration: 13.2, delay: -7.8, blur: 0.4 },
  { left: "97%", size: 3, duration: 11.8, delay: -5.0, blur: 0 },
  { left: "19%", size: 4, duration: 12.4, delay: -9.8, blur: 0.2 },
  { left: "47%", size: 6, duration: 15.2, delay: -1.1, blur: 0.6 },
  { left: "61%", size: 3, duration: 9.8, delay: -6.9, blur: 0 },
  { left: "79%", size: 4, duration: 13.6, delay: -4.2, blur: 0.2 },
];

// Gentle snow drifting directly across/over the Login & Register frosted glass box
const CARD_FLAKES = [
  { left: "7%", size: 5, duration: 7.2, delay: -1.2 },
  { left: "18%", size: 3, duration: 5.8, delay: -3.4 },
  { left: "29%", size: 4, duration: 6.8, delay: -0.6 },
  { left: "41%", size: 6, duration: 8.1, delay: -4.9 },
  { left: "53%", size: 3, duration: 5.4, delay: -2.1 },
  { left: "64%", size: 5, duration: 7.6, delay: -5.8 },
  { left: "75%", size: 4, duration: 6.2, delay: -1.9 },
  { left: "86%", size: 5, duration: 7.4, delay: -3.8 },
  { left: "93%", size: 3, duration: 6.0, delay: -0.4 },
];

export function AuthShell({
  badge = "Secure Marketplace",
  headline,
  subcopy,
  children,
}: AuthShellProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playbackRate = 1.0;

    const tryPlay = () => {
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    };

    tryPlay();
    video.addEventListener("canplay", tryPlay);
    return () => {
      video.removeEventListener("canplay", tryPlay);
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0b1120]">
      {/* Full-bleed GPU-accelerated seamless background video */}
      <video
        ref={videoRef}
        src="/videos/auth-bg.mp4"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        aria-hidden="true"
        style={{
          transform: "translate3d(0, 0, 0)",
          willChange: "transform",
          backfaceVisibility: "hidden",
        }}
        className="pointer-events-none fixed inset-0 h-full w-full object-cover"
      />

      {/* Lightweight cinematic winter scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-br from-slate-950/60 via-slate-950/42 to-sky-950/60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(125,211,252,0.18),transparent_44%),radial-gradient(circle_at_76%_50%,rgba(186,230,253,0.16),transparent_46%),radial-gradient(circle_at_84%_82%,rgba(139,92,246,0.18),transparent_48%)]"
      />

      {/* Ambient full-screen falling snowfall */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {AMBIENT_FLAKES.map((flake, i) => (
          <span
            key={i}
            className="pm-auth-flake"
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              filter: flake.blur ? `blur(${flake.blur}px)` : undefined,
            }}
          />
        ))}
      </div>

      {/* Foreground Content Grid */}
      <div className="relative z-20 flex min-h-screen flex-col">
        {/* Clean Top Bar */}
        <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-4">
            <Logo size="md" dark />
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-all hover:border-sky-200/50 hover:bg-white/20 sm:inline-flex"
            >
              <ArrowLeft size={13} />
              <span>Back to Marketplace</span>
            </Link>
          </div>

          <ThemeToggle />
        </header>

        {/* Main Split Layout */}
        <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-10 px-4 pt-2 pb-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
          {/* Left Executive Brand Showcase */}
          <aside className="hidden flex-col justify-between text-white lg:col-span-6 lg:flex">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-sky-200/40 bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-sky-100 backdrop-blur-md">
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
                      className="flex items-start gap-3.5 rounded-2xl border border-sky-200/20 bg-slate-950/38 p-4 shadow-lg backdrop-blur-md transition-colors hover:border-sky-200/35 hover:bg-slate-950/50"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400/35 to-violet-500/35 text-sky-100 ring-1 ring-white/20">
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

          {/* Right Frosted Snow-Capped Auth Card */}
          <main className="relative flex flex-col items-center justify-center lg:col-span-6">
            {/* Soft glacial cold-mist halo glowing behind the card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-6 -inset-y-6 rounded-[3rem] bg-[radial-gradient(circle_at_50%_15%,rgba(186,230,253,0.28),transparent_58%),radial-gradient(circle_at_50%_88%,rgba(139,92,246,0.22),transparent_55%)] blur-2xl"
            />

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-[450px]"
            >
              {/* Soft snowdrift cap resting naturally on the top edge of the box */}
              <svg
                aria-hidden="true"
                viewBox="0 0 450 26"
                className="pointer-events-none absolute -top-2.5 right-3 left-3 z-30 h-6 w-[calc(100%-24px)] drop-shadow-[0_2px_6px_rgba(186,230,253,0.65)]"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="pmSnowCap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
                    <stop offset="65%" stopColor="#e0f2fe" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.4" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,18 Q24,4 58,13 Q92,2 132,12 Q178,1 224,14 Q266,2 308,13 Q354,3 396,12 Q426,5 450,18 L450,24 Q420,21 384,23 Q340,20 296,23 Q246,19 196,23 Q148,19 96,23 Q48,20 0,24 Z"
                  fill="url(#pmSnowCap)"
                />
              </svg>

              {/* Frosted Ice Glass Container */}
              <div className="pm-auth-frost-card relative overflow-hidden rounded-3xl backdrop-blur-xl">
                {/* Signature icy sky-to-cobalt-to-violet frost rim */}
                <div className="h-1.5 w-full bg-gradient-to-r from-sky-200 via-sky-400 to-violet-500" />

                {/* Subtle frost shimmer inside top of card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-28 bg-gradient-to-b from-sky-200/20 via-white/5 to-transparent dark:from-sky-300/12"
                />

                {/* Form Content */}
                <div className="relative z-10 p-7 sm:p-8">{children}</div>

                {/* Gentle snowflakes visibly falling across the card surface */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-3xl"
                >
                  {CARD_FLAKES.map((flake, i) => (
                    <span
                      key={i}
                      className="pm-auth-card-flake"
                      style={{
                        left: flake.left,
                        width: flake.size,
                        height: flake.size,
                        animationDuration: `${flake.duration}s`,
                        animationDelay: `${flake.delay}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>

            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md sm:hidden"
            >
              <ArrowLeft size={13} /> Back to Marketplace Home
            </Link>
          </main>
        </div>
      </div>
    </div>
  );
}
