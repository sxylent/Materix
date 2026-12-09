import { Cat } from "lucide-react";
import type { ReactElement } from "react";

import { cn } from "@/lib/utils";

/**
 * Kopi is CampusVault's mascot: a soft 3D clay cat. The image assets are
 * deferred, so this component renders a deliberate gradient stage with a
 * silhouette in its place. When assets land they replace the <Cat> node with
 * `/mascot/kopi-<pose>.webp` inside the same square stage, which keeps layout
 * stable and avoids a broken-image state.
 */
export type KopiPose =
  | "welcome"
  | "empty-files"
  | "empty-courses"
  | "empty-assignments"
  | "upload"
  | "success"
  | "duplicate"
  | "search-empty"
  | "review"
  | "overdue"
  | "error"
  | "loading";

export type KopiSize = "sm" | "md" | "lg";

export interface KopiProps {
  pose: KopiPose;
  size?: KopiSize;
  className?: string;
}

const stageSize: Record<KopiSize, string> = {
  sm: "size-14",
  md: "size-[120px]",
  lg: "size-[180px]",
};

const markSize: Record<KopiSize, string> = {
  sm: "size-7",
  md: "size-14",
  lg: "size-24",
};

export function Kopi({ pose, size = "md", className }: KopiProps): ReactElement {
  return (
    <div
      aria-hidden
      data-mascot="kopi"
      data-pose={pose}
      className={cn(
        "bg-mascot-spotlight relative flex aspect-square shrink-0 items-center justify-center rounded-full",
        stageSize[size],
        className,
      )}
    >
      <Cat
        className={cn("text-coral-400/80", markSize[size])}
        strokeWidth={1.3}
        aria-hidden
      />
    </div>
  );
}
