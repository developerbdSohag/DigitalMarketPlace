"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  initialValue?: string;
  placeholder?: string;
  onSearch?: (keyword: string) => void;
  size?: "md" | "lg";
  className?: string;
  submitLabel?: string;
}

export function SearchBar({
  initialValue = "",
  placeholder = "Search templates, UI kits, Figma, Next.js, creators...",
  onSearch,
  size = "lg",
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
          "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-ink font-semibold text-white transition-colors hover:bg-accent",
          size === "lg" ? "h-11 px-5 text-sm" : "h-9 px-4 text-xs"
        )}
      >
        {submitLabel}
        <ArrowRight size={14} className="hidden sm:inline" />
      </button>
    </form>
  );
}
