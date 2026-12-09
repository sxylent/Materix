import type { ReactNode } from "react";

import { Kopi, type KopiPose } from "@/components/mascot/kopi";
import { cn } from "@/lib/utils";

export interface KopiNoteProps {
  children: ReactNode;
  pose?: KopiPose;
  className?: string;
}

/**
 * A short, static message from Kopi. Not a chat input: CampusVault's organizer
 * is rule-based and only reports real signals.
 */
export function KopiNote({ children, pose = "welcome", className }: KopiNoteProps) {
  return (
    <div className={cn("glass-soft flex items-start gap-3 rounded-xl p-4", className)}>
      <Kopi pose={pose} size="sm" className="mt-0.5" />
      <p className="text-sm leading-relaxed text-fg-secondary">{children}</p>
    </div>
  );
}
