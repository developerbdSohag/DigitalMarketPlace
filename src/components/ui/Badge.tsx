import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "ink";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-subtle text-ink-muted border-line",
  accent: "bg-accent-soft text-accent border-blue-200",
  success: "bg-success-soft text-success border-emerald-200",
  warning: "bg-warning-soft text-warning border-amber-200",
  danger: "bg-danger-soft text-danger border-red-200",
  ink: "bg-ink text-white border-ink",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  const s = (status || "").toLowerCase();
  if (s === "approved" || s === "paid" || s === "completed" || s === "active" || s === "verified") {
    return <Badge tone="success">{s}</Badge>;
  }
  if (s === "pending") {
    return <Badge tone="warning">{s}</Badge>;
  }
  if (s === "rejected" || s === "failed" || s === "blocked" || s === "removed") {
    return <Badge tone="danger">{s}</Badge>;
  }
  return <Badge tone="neutral">{s || "unknown"}</Badge>;
}
