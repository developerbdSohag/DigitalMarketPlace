import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({
  rating,
  size = 14,
  className,
}: {
  rating: number;
  size?: number;
  className?: string;
}) {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = i <= Math.floor(rounded);
        return (
          <Star
            key={i}
            size={size}
            className={cn(
              filled ? "fill-amber-400 text-amber-400" : "fill-transparent text-zinc-300"
            )}
          />
        );
      })}
    </span>
  );
}
