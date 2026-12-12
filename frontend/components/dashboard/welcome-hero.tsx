import { ClipboardList, UploadCloud } from "lucide-react";
import Link from "next/link";

import { Mascot } from "@/components/mascot/mascot";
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
    <section className="liquid-glass-hero relative flex flex-col justify-center overflow-hidden rounded-2xl p-6 [--mascot-w:clamp(150px,16vw,210px)] sm:min-h-[260px] lg:p-8">
      <div className="flex items-center gap-6">
        <div className="relative z-10 min-w-0 flex-1 space-y-4">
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
            <Button asChild variant="default">
              <Link href="/assignments">
                <ClipboardList className="size-4" aria-hidden />
                Buat tugas
              </Link>
            </Button>
          </div>
        </div>

        {/* Ruang untuk panggung maskot agar teks tidak tertimpa. */}
        <div
          aria-hidden
          className="hidden w-[var(--mascot-w)] shrink-0 sm:block"
        />
      </div>

      {/* Panggung maskot setinggi kartu hero. Hanya kucing yang ter-clip;
          glow sengaja di luar panggung agar lingkarannya tetap utuh. */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-6 hidden w-[var(--mascot-w)] sm:block lg:right-8"
      >
        {/* Pusat glow: x 44% (titik tengah badan/wajah kucing) dan tepat di
            tengah tinggi kucing (0.59 × lebar = setengah dari 1.18 × lebar). */}
        <div className="bg-mascot-spotlight pointer-events-none absolute left-[44%] bottom-[calc(var(--mascot-w)*0.59)] size-[calc(var(--mascot-w)*1.15)] -translate-x-1/2 translate-y-1/2 rounded-full blur-2xl" />
        <div className="relative h-full w-full overflow-hidden">
          <Mascot className="absolute inset-x-0 bottom-0 w-full [--mx-drop:-2200px]" />
        </div>
      </div>
    </section>
  );
}
