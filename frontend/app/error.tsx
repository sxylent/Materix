"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Kopi } from "@/components/mascot/kopi";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-canvas px-4 py-16 text-center">
      <Kopi pose="error" size="md" />
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-brand">
        Terjadi kesalahan
      </p>
      <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-fg">
        Halaman gagal dimuat
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-fg-muted">
        Muat ulang halaman ini. Jika masalah berlanjut, periksa koneksi ke server
        lokal CampusVault.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={reset}>Coba lagi</Button>
        <Button asChild variant="secondary">
          <Link href="/dashboard">Kembali ke dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
