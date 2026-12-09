import { ClipboardList, UploadCloud } from "lucide-react";
import Link from "next/link";

import { Kopi } from "@/components/mascot/kopi";
import { Button } from "@/components/ui/button";

export interface WelcomeHeroProps {
  firstName?: string;
  totalFiles: number;
  totalCourses: number;
  pendingClassifications: number;
}

export function WelcomeHero({
  firstName,
  totalFiles,
  totalCourses,
  pendingClassifications,
}: WelcomeHeroProps) {
  return (
    <section className="bg-mesh-hero rounded-xl border border-border/60 p-6 lg:p-8">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">
            Ruang belajar
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg lg:text-3xl">
            {firstName ? (
              <>
                Selamat datang,{" "}
                <span className="text-gradient-hero">{firstName}</span>.
              </>
            ) : (
              "Selamat datang."
            )}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-fg-secondary">
            {totalFiles} berkas · {totalCourses} mata kuliah ·{" "}
            {pendingClassifications} rekomendasi menunggu tinjauan.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild>
              <Link href="/uploads">
                <UploadCloud className="size-4" aria-hidden />
                Unggah berkas
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/assignments">
                <ClipboardList className="size-4" aria-hidden />
                Buat tugas
              </Link>
            </Button>
          </div>
        </div>
        <Kopi pose="welcome" size="lg" className="hidden sm:block" />
      </div>
    </section>
  );
}
