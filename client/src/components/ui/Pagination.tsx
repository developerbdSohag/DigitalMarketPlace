"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  className?: string;
  label?: string;
}

export function Pagination({
  pagination,
  onPageChange,
  className,
  label = "results",
}: PaginationProps) {
  const { page, pageSize, total, totalPages } = pagination;
  if (total === 0) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-3.5 shadow-xs",
        className
      )}
    >
      <p className="text-xs text-ink-muted">
        Showing{" "}
        <span className="font-mono font-bold text-ink">
          {startItem}–{endItem}
        </span>{" "}
        of <span className="font-mono font-bold text-ink">{total}</span> {label}
        <span className="ml-2 hidden text-ink-subtle sm:inline">
          (Page {page} of {totalPages})
        </span>
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="pm-neu-btn inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-3.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft size={14} />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            onClick={() => onPageChange(p)}
            className={cn(
              "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full font-mono text-xs font-bold transition-all",
              p === page ? "pm-neu-btn-active" : "pm-neu-btn"
            )}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="pm-neu-btn inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-3.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </nav>
  );
}
