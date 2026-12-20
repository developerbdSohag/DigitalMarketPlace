"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, X, Snowflake } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  initialValue?: string;
  placeholder?: string;
  onSearch?: (keyword: string) => void;
  size?: "md" | "lg";
  variant?: "default" | "ice";
  className?: string;
  submitLabel?: string;
}

const SNOW_PARTICLES = [
  { left: "4%", top: "-16px", size: 6, delay: "0s", duration: "4.6s" },
  { left: "14%", top: "-10px", size: 4, delay: "1.1s", duration: "5.2s" },
  { left: "26%", top: "-18px", size: 7, delay: "0.4s", duration: "4.9s" },
  { left: "41%", top: "-12px", size: 5, delay: "2.0s", duration: "5.5s" },
  { left: "58%", top: "-16px", size: 6, delay: "0.9s", duration: "4.4s" },
  { left: "71%", top: "-14px", size: 4, delay: "1.7s", duration: "5.1s" },
  { left: "84%", top: "-18px", size: 7, delay: "0.2s", duration: "4.8s" },
  { left: "93%", top: "-11px", size: 5, delay: "1.4s", duration: "5.3s" },
];

const DEW_DROPS = [
  { left: "9%", top: "-3px", size: 6, delay: "0s" },
  { left: "23%", bottom: "-3px", size: 5, delay: "0.9s" },
  { left: "48%", top: "-4px", size: 7, delay: "1.6s" },
  { left: "68%", bottom: "-3px", size: 6, delay: "0.5s" },
  { left: "88%", top: "-3px", size: 5, delay: "1.2s" },
];

export function SearchBar({
  initialValue = "",
  placeholder = "Search templates, UI kits, Figma, Next.js, creators...",
  onSearch,
  size = "lg",
  variant = "ice",
  className,
  submitLabel = "Search",
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (onSearch) {
      onSearch(trimmed);
      return;
    }
    const target = trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : "/explore";
    router.push(target);
  };

  if (variant === "ice") {
    return (
      <div className={cn("pm-ice-wrapper relative w-full", className)}>
        {/* Ambient cold mist clouds surrounding the search bar */}
        <div
          aria-hidden="true"
          className="pm-mist-cloud pointer-events-none absolute -inset-x-5 -inset-y-4 rounded-[36px]"
        />
        <div
          aria-hidden="true"
          className="pm-mist-cloud-2 pointer-events-none absolute -inset-x-3 -inset-y-3 rounded-[30px]"
        />

        {/* Gently falling snow / frost crystals */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-2 -top-5 -bottom-4 overflow-hidden rounded-[32px]"
        >
          {SNOW_PARTICLES.map((flake, i) => (
            <span
              key={i}
              style={{
                left: flake.left,
                top: flake.top,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
              }}
              className="pm-snowflake"
            />
          ))}
        </div>

        {/* Floating tiny ice crystal accents on outer corners */}
        <Snowflake
          aria-hidden="true"
          size={15}
          className="pm-crystal-float pointer-events-none absolute -top-2.5 -left-2 z-20 text-sky-400/90 drop-shadow-[0_0_8px_rgba(56,189,248,0.65)] dark:text-cyan-300"
        />
        <Snowflake
          aria-hidden="true"
          size={13}
          style={{ animationDelay: "1.4s" }}
          className="pm-crystal-float pointer-events-none absolute -right-1.5 -bottom-2 z-20 text-cyan-500/80 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)] dark:text-sky-300"
        />

        {/* Dew droplets glistening on the icy rim */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
          {DEW_DROPS.map((dew, idx) => (
            <span
              key={idx}
              style={{
                left: dew.left,
                top: dew.top,
                bottom: dew.bottom,
                width: `${dew.size}px`,
                height: `${dew.size}px`,
                animationDelay: dew.delay,
              }}
              className="pm-dew-drop"
            />
          ))}
        </div>

        {/* Main Frosted Ice Search Bar */}
        <form
          onSubmit={handleSubmit}
          className={cn(
            "pm-ice-bar relative z-10 flex w-full items-center overflow-hidden rounded-2xl transition-all duration-300",
            size === "lg" ? "p-1.5 pl-4" : "p-1 pl-3.5"
          )}
        >
          {/* Specular ice shimmer sweep */}
          <span aria-hidden="true" className="pm-ice-shimmer pointer-events-none" />

          <span className="relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 ring-1 ring-sky-400/30 dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-cyan-300/30">
            <Search size={size === "lg" ? 16 : 14} aria-hidden="true" />
          </span>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label="Search digital products"
            className={cn(
              "relative z-10 w-full bg-transparent px-3 font-medium text-ink placeholder:text-slate-500 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-400",
              size === "lg" ? "h-11 text-sm sm:text-[15px]" : "h-9 text-sm"
            )}
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                if (onSearch) onSearch("");
              }}
              className="relative z-10 mr-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-sky-500/10 text-slate-600 transition-colors hover:bg-sky-500/20 hover:text-sky-700 dark:text-slate-300 dark:hover:text-white"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}

          <button
            type="submit"
            className={cn(
              "pm-ice-btn relative z-10 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl font-semibold text-white",
              size === "lg" ? "h-11 px-5 text-sm" : "h-9 px-4 text-xs"
            )}
          >
            <span>{submitLabel}</span>
            <ArrowRight size={14} className="hidden sm:inline" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "relative flex w-full items-center rounded-2xl border border-line-strong bg-surface shadow-[0_6px_24px_-12px_rgba(15,23,42,0.12)] transition-all focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10",
        size === "lg" ? "p-1.5 pl-4" : "p-1 pl-3.5",
        className
      )}
    >
      <Search
        size={size === "lg" ? 19 : 16}
        className="shrink-0 text-ink-subtle"
        aria-hidden="true"
      />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label="Search digital products"
        className={cn(
          "w-full bg-transparent px-3 text-ink placeholder:text-ink-subtle focus:outline-none",
          size === "lg" ? "h-11 text-sm sm:text-[15px]" : "h-9 text-sm"
        )}
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            if (onSearch) onSearch("");
          }}
          className="mr-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-subtle hover:bg-surface-subtle hover:text-ink"
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      )}
      <button
        type="submit"
        className={cn(
          "pm-neu-btn-active inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl font-semibold text-white",
          size === "lg" ? "h-11 px-5 text-sm" : "h-9 px-4 text-xs"
        )}
      >
        {submitLabel}
        <ArrowRight size={14} className="hidden sm:inline" />
      </button>
    </form>
  );
}
