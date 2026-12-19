import React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-white hover:bg-accent active:bg-accent-hover shadow-xs border border-transparent",
  secondary:
    "bg-accent text-white hover:bg-accent-hover shadow-xs border border-transparent",
  outline:
    "bg-surface text-ink border border-line-strong hover:bg-surface-subtle hover:border-ink/30",
  ghost:
    "bg-transparent text-ink-muted hover:text-ink hover:bg-surface-subtle border border-transparent",
  danger:
    "bg-danger text-white hover:bg-red-800 border border-transparent shadow-xs",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs font-semibold rounded-lg gap-1.5",
  md: "h-10 px-4.5 text-sm font-semibold rounded-lg gap-2",
  lg: "h-12 px-6 text-sm font-semibold rounded-xl gap-2",
  icon: "h-9 w-9 rounded-lg justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap transition-all duration-200 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading && (
          <svg
            className="h-4 w-4 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
