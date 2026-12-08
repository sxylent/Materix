"use client";

import { FolderOpen, RefreshCw, Sparkles, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ClassificationCard } from "@/components/classification/classification-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import type { ClassificationList } from "@/types/classification";

export default function SmartOrganizerPage() {
  const [items, setItems] = useState<ClassificationList["items"]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    apiFetch<ClassificationList>("/api/classification/pending")
      .then((data) => {
        if (!cancelled) {
          setItems(data.items);
          setTotal(data.total);
          setError(null);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Tidak dapat memuat rekomendasi klasifikasi.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [version]);

  function refresh() {
    setLoading(true);
    setVersion((current) => current + 1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Organizer"
        description="Tinjau rekomendasi klasifikasi sebelum diterapkan. Tidak ada berkas yang dipindahkan tanpa persetujuan Anda."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={refresh} disabled={loading}>
              <RefreshCw className="size-4" aria-hidden />
              Muat ulang
            </Button>
            <Button asChild>
              <Link href="/files">
                <FolderOpen className="size-4" aria-hidden />
                Buka Semua Berkas
              </Link>
            </Button>
          </div>
        }
      />

      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-indigo-900">
        <p className="font-medium">Klasifikasi lokal berbasis aturan</p>
        <p className="mt-1 leading-relaxed text-indigo-800">
          Rekomendasi dihasilkan dari kamus kata kunci, ekstraksi topik, dan
          pola nama berkas. Angka “skor sinyal” menunjukkan kekuatan sinyal,
          bukan probabilitas. Selalu tinjau sebelum menerapkan.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={refresh}
          >
            Coba lagi
          </Button>
        </div>
      )}

      {loading && !error && (
        <div className="space-y-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!loading && !error && total === 0 && (
        <EmptyState
          icon={Sparkles}
          title="Belum ada rekomendasi untuk ditinjau"
          description="Buka Semua Berkas, pilih aksi “Klasifikasikan” pada berkas yang sudah diekstrak, lalu kembali ke sini untuk meninjau saran mata kuliah, topik, jenis, dan nama berkas."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild variant="secondary">
                <Link href="/files">
                  <FolderOpen className="size-4" aria-hidden />
                  Buka Semua Berkas
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/uploads">
                  <UploadCloud className="size-4" aria-hidden />
                  Unggah berkas baru
                </Link>
              </Button>
            </div>
          }
        />
      )}

      {!loading && !error && total > 0 && (
        <div className="space-y-4">
          <p className="text-sm text-zinc-500">
            <span className="font-semibold text-zinc-900">{total}</span>{" "}
            rekomendasi menunggu tinjauan.
          </p>
          {items.map((result) => (
            <ClassificationCard
              key={result.id}
              result={result}
              onChanged={refresh}
            />
          ))}
        </div>
      )}
    </div>
  );
}
