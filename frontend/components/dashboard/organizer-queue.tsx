import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

export interface OrganizerQueueProps {
  pending: number;
}

export function OrganizerQueue({ pending }: OrganizerQueueProps) {
  if (pending === 0) {
    return null;
  }

  return (
    <div className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="liquid-glass-inset flex size-10 shrink-0 items-center justify-center rounded-xl text-coral-600">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-semibold text-fg">
            {pending} rekomendasi menunggu tinjauan
          </p>
          <p className="text-xs text-fg-secondary">
            Periksa mata kuliah, topik, dan nama berkas sebelum diterapkan.
          </p>
        </div>
      </div>
      <Link
        href="/uploads"
        className="liquid-glass-inset liquid-glass-inset-hover inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-brand hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Tinjau di Upload Center
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
