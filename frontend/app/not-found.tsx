import { Compass } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-zinc-50 px-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
        <Compass className="size-6" aria-hidden />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
        Kesalahan 404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-500">
        Alamat yang Anda buka tidak tersedia. Periksa kembali tautan atau kembali
        ke dashboard.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Kembali ke dashboard</Link>
      </Button>
    </div>
  );
}
