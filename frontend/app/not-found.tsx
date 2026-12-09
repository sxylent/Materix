import Link from "next/link";

import { Kopi } from "@/components/mascot/kopi";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-canvas px-4 py-16 text-center">
      <Kopi pose="error" size="lg" />
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-brand">
        Kesalahan 404
      </p>
      <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-fg">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-fg-muted">
        Alamat yang Anda buka tidak tersedia. Periksa kembali tautan atau kembali
        ke dashboard.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Kembali ke dashboard</Link>
      </Button>
    </div>
  );
}
