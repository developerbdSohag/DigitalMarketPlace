import { cn } from "@/lib/utils";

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

export function StatCard({ label, value, hint, icon: Icon, tone = "accent" }: StatCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-ink-muted">{label}</p>
          <p className="mt-2 font-mono text-2xl font-bold text-ink">{value}</p>
        </div>
        <span
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            toneStyles[tone]
          )}
        >
          <Icon size={18} />
        </span>
      </div>
      {hint && <p className="mt-3 text-[11px] text-ink-subtle">{hint}</p>}
    </div>
  );
}
