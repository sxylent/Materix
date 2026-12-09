import { cn } from "@/lib/utils";

export interface LogoProps {
  size?: "sm" | "md";
  showWordmark?: boolean;
  wordmarkClassName?: string;
  className?: string;
}

/**
 * CampusVault mark: a cat-ear vault silhouette with a keyhole.
 * The ears belong to Kopi; the keyhole carries the "vault" idea.
 */
export function Logo({
  size = "sm",
  showWordmark = true,
  wordmarkClassName,
  className,
}: LogoProps) {
  const tile = size === "sm" ? "size-8" : "size-9";
  const mark = size === "sm" ? "size-4.5" : "size-5";

  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg bg-cta-coral text-white shadow-warm",
          tile,
        )}
        aria-hidden={showWordmark || undefined}
        aria-label={showWordmark ? undefined : "CampusVault"}
        role={showWordmark ? undefined : "img"}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={mark}
          aria-hidden
          focusable="false"
        >
          <path
            d="M5 20V9.6L3.2 7.8 6.2 4.6 9.2 7.6h5.6l3-3 3 3.2-1.8 1.8V20a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="11.4" r="1.7" fill="currentColor" />
          <path
            d="M12 12.7v3.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={cn(
            "font-display truncate text-sm font-semibold text-fg",
            wordmarkClassName,
          )}
        >
          CampusVault
        </span>
      )}
    </span>
  );
}
