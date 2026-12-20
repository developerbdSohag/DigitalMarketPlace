import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  href?: string | null;
  dark?: boolean;
}

export function Logo({ className, size = "md", href = "/", dark = false }: LogoProps) {
  const iconSizes = {
    sm: "h-7 w-7 rounded-lg",
    md: "h-8 w-8 rounded-lg",
    lg: "h-10 w-10 rounded-xl",
  };
  const textSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-xl",
  };

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center shadow-sm",
          dark ? "bg-white text-[#0f172a]" : "bg-[#0f172a] text-white dark:bg-gradient-to-br dark:from-blue-600 dark:to-violet-600",
          iconSizes[size]
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="8" height="8" rx="1.5" fill="currentColor" />
          <rect x="13" y="3" width="8" height="8" rx="1.5" fill={dark ? "#2563EB" : "#60A5FA"} />
          <rect x="3" y="13" width="8" height="8" rx="1.5" fill="currentColor" fillOpacity="0.45" />
          <rect x="13" y="13" width="8" height="8" rx="1.5" fill="currentColor" />
        </svg>
      </span>
      <span
        className={cn(
          "font-heading font-bold tracking-tight",
          dark ? "text-white" : "text-ink",
          textSizes[size]
        )}
      >
        Pixel<span className={dark ? "text-blue-400" : "text-blue-600 dark:text-blue-400"}>Mart</span>
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus-visible:rounded-lg">
      {content}
    </Link>
  );
}
