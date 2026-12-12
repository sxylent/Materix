import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  mascot?: string;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  mascot,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "liquid-glass-empty-state flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center",
        className,
      )}
    >
      {mascot ? (
        <div className="flex size-12 items-center justify-center rounded-full bg-coral-50 text-brand">
          <Icon className="size-6" aria-hidden />
        </div>
      ) : (
        <div className="flex size-12 items-center justify-center rounded-full bg-coral-50 text-brand">
          <Icon className="size-6" aria-hidden />
        </div>
      )}
      <h3 className="mt-4 text-base font-semibold text-fg">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-fg-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
