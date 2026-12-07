import { Suspense } from "react";

import { BackendHealth } from "@/components/system/backend-health";
import { BackendStatusCard } from "@/components/system/backend-status-card";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-zinc-50 px-4 py-12">
      <main className="w-full max-w-2xl space-y-8">
        <header className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
            Academic File Management
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">
            CampusVault
          </h1>
          <p className="max-w-xl text-zinc-600">
            Pusat penyimpanan dan pengorganisasian berkas akademik dengan
            pemrosesan dokumen lokal. Tahap saat ini: fondasi project.
          </p>
        </header>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 text-sm">
          <h2 className="text-sm font-semibold text-zinc-900">
            Pemeriksaan dari server
          </h2>
          <p className="mt-1 text-zinc-500">
            Halaman ini membaca status API setiap permintaan.
          </p>
          <div className="mt-4">
            <Suspense
              fallback={
                <p className="text-zinc-600">Memeriksa koneksi backend...</p>
              }
            >
              <BackendHealth />
            </Suspense>
          </div>
        </section>

        <BackendStatusCard />

        <footer className="text-xs text-zinc-500">
          Frontend: localhost:3000 · Backend: localhost:8000 · Dokumentasi API:{" "}
          <a
            className="font-medium text-indigo-600 hover:text-indigo-700"
            href="http://localhost:8000/docs"
            target="_blank"
            rel="noreferrer"
          >
            /docs
          </a>
        </footer>
      </main>
    </div>
  );
}
