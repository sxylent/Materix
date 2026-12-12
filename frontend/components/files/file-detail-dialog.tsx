"use client";

import { FileSearch, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ExtractionBadge, EXTRACTION_LABELS } from "@/components/files/extraction-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { ExtractionDetail, FileItem } from "@/types/file";

const PREVIEW_LIMIT = 2000;

interface FileDetailDialogProps {
  file: FileItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}

export function FileDetailDialog({
  file,
  open,
  onOpenChange,
  onChanged,
}: FileDetailDialogProps) {
  const [detail, setDetail] = useState<ExtractionDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<ExtractionDetail>(`/api/files/${file.id}/extraction`)
      .then((data) => {
        if (!cancelled) {
          setDetail(data);
          setMissing(false);
          setError(null);
        }
      })
      .catch((caught) => {
        if (cancelled) {
          return;
        }
        if (caught instanceof ApiError && caught.status === 404) {
          setMissing(true);
          setDetail(null);
        } else {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Tidak dapat memuat hasil ekstraksi.",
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
  }, [file.id]);

  async function handleExtract() {
    setRunning(true);
    setError(null);

    try {
      const data = await apiFetch<ExtractionDetail>(
        `/api/files/${file.id}/extract`,
        { method: "POST" },
      );
      setDetail(data);
      setMissing(false);
      toast.success(
        data.extraction_status === "success"
          ? "Teks dokumen berhasil diekstrak."
          : `Ekstraksi selesai dengan status: ${EXTRACTION_LABELS[data.extraction_status]}.`,
      );
      onChanged();
    } catch (caught) {
      toast.error(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat menjalankan ekstraksi.",
      );
    } finally {
      setRunning(false);
    }
  }

  const preview =
    detail && detail.extracted_text.length > PREVIEW_LIMIT
      ? `${detail.extracted_text.slice(0, PREVIEW_LIMIT)}…`
      : (detail?.extracted_text ?? "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 break-all">
            <FileSearch className="size-4 shrink-0 text-brand" aria-hidden />
            {file.display_filename}
          </DialogTitle>
          <DialogDescription>
            Detail metadata dan status ekstraksi teks lokal. Berkas asli tetap
            tersimpan dengan nama {file.original_filename}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                Jenis
              </dt>
              <dd className="mt-1">
                <Badge variant="outline">{file.extension.toUpperCase()}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                Ukuran
              </dt>
              <dd className="mt-1 text-fg">{formatBytes(file.file_size)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                Mata kuliah
              </dt>
              <dd className="mt-1 text-fg">
                {file.course_name ?? "Tanpa mata kuliah"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                Folder
              </dt>
              <dd className="mt-1 text-fg">
                {file.folder_name ?? "Tanpa folder"}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                Diunggah
              </dt>
              <dd className="mt-1 text-fg">
                {formatDateTime(file.uploaded_at)}
              </dd>
            </div>
          </dl>

          <div className="rounded-lg border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-fg">
                  Ekstraksi teks
                </p>
                <ExtractionBadge
                  status={detail?.extraction_status ?? file.extraction_status}
                  pageCount={detail?.page_count ?? file.extraction_page_count}
                />
              </div>
              {detail?.processed_at && (
                <p className="text-xs text-fg-muted">
                  Diproses {formatDateTime(detail.processed_at)}
                </p>
              )}
            </div>

            {loading && (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </div>
            )}

            {!loading && error && (
              <p className="mt-3 text-sm text-red-700">{error}</p>
            )}

            {!loading && missing && !error && (
              <p className="mt-3 text-sm text-fg-secondary">
                Berkas ini belum memiliki catatan ekstraksi. Jalankan ekstraksi
                untuk memproses teksnya secara lokal.
              </p>
            )}

            {!loading && detail && (
              <div className="mt-3 space-y-2">
                {detail.page_count !== null && (
                  <p className="text-xs text-fg-muted">
                    Jumlah halaman: {detail.page_count}
                  </p>
                )}

                {detail.extraction_error && (
                  <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
                    {detail.extraction_error}
                  </p>
                )}

                {preview ? (
                  <>
                    <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md bg-surface-tint p-3 text-xs leading-relaxed text-fg-secondary ring-1 ring-inset ring-border" data-lenis-prevent>
                      {preview}
                    </pre>
                    <p className="text-xs text-fg-muted">
                      Cuplikan teks hasil ekstraksi lokal
                      {detail.extracted_text.length > PREVIEW_LIMIT
                        ? ` (${detail.extracted_text.length.toLocaleString("id-ID")} karakter tersimpan)`
                        : ""}
                      . Kualitas teks bergantung pada isi dokumen asli.
                    </p>
                  </>
                ) : (
                  !detail.extraction_error && (
                    <p className="text-sm text-fg-secondary">
                      Tidak ada teks yang dapat ditampilkan untuk berkas ini.
                    </p>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
          <Button
            type="button"
            onClick={() => void handleExtract()}
            disabled={running || loading}
          >
            <RefreshCw
              className={`size-4 ${running ? "animate-spin" : ""}`}
              aria-hidden
            />
            {running ? "Memproses..." : "Ekstrak ulang"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
