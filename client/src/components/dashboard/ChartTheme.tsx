"use client";

import React from "react";
import { useTheme } from "@/context/ThemeContext";

export interface ChartPalette {
  isDark: boolean;
  grid: string;
  axisLine: string;
  tick: string;
  cursorFill: string;
  cursorStroke: string;
  revenue: string;
  revenueGradTop: string;
  revenueGradMid: string;
  revenueGradBottom: string;
  revenueDotFill: string;
  usersTop: string;
  usersBottom: string;
  grossTop: string;
  grossBottom: string;
  netTop: string;
  netBottom: string;
  spending: string;
  spendingGradTop: string;
  spendingGradBottom: string;
  pie: string[];
  pieStroke: string;
  legendText: string;
}

const LIGHT_PALETTE: ChartPalette = {
  isDark: false,
  grid: "#e2e8f0",
  axisLine: "#cbd5e1",
  tick: "#64748b",
  cursorFill: "rgba(37, 99, 235, 0.06)",
  cursorStroke: "rgba(37, 99, 235, 0.35)",
  revenue: "#2563eb",
  revenueGradTop: "rgba(37, 99, 235, 0.32)",
  revenueGradMid: "rgba(99, 102, 241, 0.12)",
  revenueGradBottom: "rgba(255, 255, 255, 0)",
  revenueDotFill: "#ffffff",
  usersTop: "#6366f1",
  usersBottom: "#2563eb",
  grossTop: "#60a5fa",
  grossBottom: "#2563eb",
  netTop: "#34d399",
  netBottom: "#059669",
  spending: "#6366f1",
  spendingGradTop: "rgba(99, 102, 241, 0.32)",
  spendingGradBottom: "rgba(255, 255, 255, 0)",
  pie: [
    "#2563EB", // Royal Blue
    "#7C3AED", // Violet
    "#0EA5E9", // Sky
    "#10B981", // Emerald
    "#F59E0B", // Amber
    "#EC4899", // Rose
    "#14B8A6", // Teal
    "#F97316", // Coral
  ],
  pieStroke: "#ffffff",
  legendText: "#334155",
};

const DARK_PALETTE: ChartPalette = {
  isDark: true,
  grid: "rgba(148, 163, 184, 0.14)",
  axisLine: "rgba(148, 163, 184, 0.22)",
  tick: "#94a3b8",
  cursorFill: "rgba(56, 189, 248, 0.09)",
  cursorStroke: "rgba(56, 189, 248, 0.45)",
  revenue: "#38bdf8",
  revenueGradTop: "rgba(56, 189, 248, 0.38)",
  revenueGradMid: "rgba(129, 140, 248, 0.14)",
  revenueGradBottom: "rgba(17, 24, 39, 0)",
  revenueDotFill: "#111827",
  usersTop: "#a78bfa",
  usersBottom: "#38bdf8",
  grossTop: "#60a5fa",
  grossBottom: "#3b82f6",
  netTop: "#34d399",
  netBottom: "#10b981",
  spending: "#a78bfa",
  spendingGradTop: "rgba(167, 139, 250, 0.36)",
  spendingGradBottom: "rgba(17, 24, 39, 0)",
  pie: [
    "#60A5FA", // Soft Blue
    "#A78BFA", // Soft Violet
    "#38BDF8", // Sky Cyan
    "#34D399", // Mint Emerald
    "#FBBF24", // Warm Amber
    "#F472B6", // Soft Rose
    "#2DD4BF", // Soft Teal
    "#FB923C", // Soft Coral
  ],
  pieStroke: "#111827",
  legendText: "#cbd5e1",
};

export function useChartTheme(): ChartPalette {
  const { isDark } = useTheme();
  return isDark ? DARK_PALETTE : LIGHT_PALETTE;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  fill?: string;
  payload?: Record<string, any>;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  valueFormatter?: (value: number, name: string, item: TooltipPayloadItem) => string;
  labelFormatter?: (label: string) => string;
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
  labelFormatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const header = label
    ? labelFormatter
      ? labelFormatter(label)
      : label
    : payload[0]?.name || "";

  return (
    <div className="min-w-[148px] rounded-xl border border-line-strong bg-surface/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
      {header && (
        <p className="mb-1.5 border-b border-line pb-1.5 font-heading text-[11px] font-bold uppercase tracking-wide text-ink-muted">
          {header}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const name = String(entry.name ?? "");
          const rawVal = Number(entry.value ?? 0);
          const dotColor =
            entry.payload?.__sliceColor ||
            entry.payload?.payload?.__sliceColor ||
            (entry.color && !String(entry.color).startsWith("url(") ? entry.color : null) ||
            (entry.fill && !String(entry.fill).startsWith("url(") ? entry.fill : null) ||
            "#3b82f6";
          const formatted = valueFormatter
            ? valueFormatter(rawVal, name, entry)
            : rawVal.toLocaleString();

          return (
            <div key={`${name}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
                <span>{name}</span>
              </span>
              <span className="font-mono font-bold tabular-nums text-ink">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
