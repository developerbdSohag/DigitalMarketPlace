"use client";

import { cn } from "@/lib/utils";
import { useDashboardRole } from "@/components/dashboard/DashboardShell";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tone?: "default" | "accent" | "success" | "warning" | "danger";
}

const toneStyles = {
  default: "bg-surface-subtle text-ink",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

const adminBarTone = {
  default: "bg-slate-400 dark:bg-slate-500",
  accent: "bg-violet-600 dark:bg-violet-400",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "accent" }: StatCardProps) {
  const role = useDashboardRole();

  // Admin: Sharp architectural telemetry card with left vertical accent bar
  if (role === "admin") {
    return (
      <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-violet-500/20 bg-surface p-5 shadow-xs transition-colors hover:border-violet-500/40">
        <span
          aria-hidden="true"
          className={cn("absolute top-0 bottom-0 left-0 w-1", adminBarTone[tone])}
        />
        <div className="flex items-start justify-between gap-3 pl-1.5">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              {label}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-ink tabular-nums">
              {value}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ring-black/5 dark:ring-white/10",
              toneStyles[tone]
            )}
          >
            <Icon size={17} />
          </span>
        </div>
        {hint && (
          <p className="mt-3 pl-1.5 font-mono text-[10px] text-ink-subtle">{hint}</p>
        )}
      </div>
    );
  }

  // Seller: Elevated studio card with top emerald-to-teal hairline rim
  if (role === "seller") {
    return (
      <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-500/20 bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md">
        <span
          aria-hidden="true"
          className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"
        />
        <div className="flex items-start justify-between gap-3 pt-0.5">
          <div>
            <p className="text-xs font-semibold text-ink-muted">{label}</p>
            <p className="mt-2 font-heading text-2xl font-extrabold text-ink tabular-nums">
              {value}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
              tone === "accent"
                ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"
                : toneStyles[tone]
            )}
          >
            <Icon size={18} />
          </span>
        </div>
        {hint && <p className="mt-3 text-[11px] font-medium text-ink-subtle">{hint}</p>}
      </div>
    );
  }

  // Buyer: Airy consumer library pill card with circular icon & subtle corner glow
  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-sky-500/20 bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-400/45 hover:shadow-md">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-sky-400/12 blur-xl"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-ink-muted">{label}</p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-ink tabular-nums">
            {value}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-xs",
            tone === "accent"
              ? "bg-sky-500/12 text-sky-600 dark:text-sky-300"
              : toneStyles[tone]
          )}
        >
          <Icon size={19} />
        </span>
      </div>
      {hint && <p className="relative mt-3 text-[11px] text-ink-subtle">{hint}</p>}
    </div>
  );
}
