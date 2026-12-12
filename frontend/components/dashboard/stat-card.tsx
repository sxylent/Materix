import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: "default" | "focus";
  className?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "default",
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        "liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract liquid-glass-refract",
        className,
      )}
    >
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-fg-muted">
            {label}
          </p>
          <p className="text-2xl font-semibold tabular-nums tracking-tight text-fg">
            {value}
          </p>
          {hint && <p className="text-xs text-fg-muted">{hint}</p>}
        </div>
        <span
          className={cn(
            "liquid-glass-inset liquid-glass-inset-hover flex size-10 shrink-0 items-center justify-center rounded-xl",
            tone === "focus"
              ? "text-coral-700 ring-1 ring-inset ring-coral-200/80"
              : "text-coral-600",
          )}
        >
          <Icon className="size-4.5" aria-hidden />
        </span>
      </CardContent>
    </Card>
  );
}
