import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { GuestGate } from "@/components/layout/guest-gate";

const highlights = [
  "Kelompokkan berkas per semester, mata kuliah, dan folder.",
  "Ekstraksi teks dan klasifikasi berjalan sepenuhnya lokal.",
  "Pencarian isi dokumen, pratinjau PDF, dan pelacak tugas.",
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract m-3 hidden flex-col justify-between rounded-3xl p-10 lg:flex">
        <Logo size="md" />

        <div className="max-w-md space-y-6">
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-fg">
            Ruang belajar yang rapi,{" "}
            <span className="text-gradient-hero">tanpa API eksternal.</span>
          </h1>
          <ul className="space-y-3">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-fg-secondary"
              >
                <span className="liquid-glass-inset mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-brand">
                  <Check className="size-3" aria-hidden />
                </span>
                {item}
              </li>
            ))}
          </ul>

        </div>

        <p className="text-xs text-fg-muted">
          Penyimpanan lokal · Tanpa API eksternal
        </p>
      </aside>

      <div className="flex flex-1 flex-col">
        <div className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract flex items-center justify-between border-b border-white/80 px-5 py-4 lg:hidden">
          <Logo size="sm" />

        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <GuestGate>{children}</GuestGate>
        </div>

        <p className="pb-6 text-center text-xs text-fg-muted">
          Penyimpanan lokal · Tanpa API eksternal
        </p>
      </div>
    </div>
  );
}
