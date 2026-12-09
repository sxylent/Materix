import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Kopi } from "@/components/mascot/kopi";
import { KopiNote } from "@/components/mascot/kopi-note";

export interface OrganizerQueueProps {
  pending: number;
}

export function OrganizerQueue({ pending }: OrganizerQueueProps) {
  if (pending === 0) {
    return (
      <KopiNote pose="review">
        Antrean telaah kosong. Unggah berkas baru untuk memulai analisis lokal.
      </KopiNote>
    );
  }

  return (
    <div className="glass-tint flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <Kopi pose="review" size="sm" />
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
        href="/smart-organizer"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Tinjau sekarang
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
