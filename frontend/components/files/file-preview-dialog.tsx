"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileWarning,
  Info,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { API_BASE_URL, ApiError, apiDownload } from "@/lib/api";
import { documentTypeLabel } from "@/lib/classification";
import { EXTRACTION_LABELS } from "@/components/files/extraction-badge";
import { formatBytes, formatDateTime } from "@/lib/format";
import { isPreviewable } from "@/lib/files";
import type { ExtractionStatus } from "@/types/file";

export interface PreviewFile {
  id: number;
  display_filename: string;
  original_filename: string;
  extension: string;
  mime_type: string;
  file_size: number;
  course_name: string | null;
  document_type: string | null;
  uploaded_at: string;
  folder_name?: string | null;
  extraction_status?: string | null;
  topic?: string | null;
}

interface FilePreviewDialogProps {
  file: PreviewFile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}

export function FilePreviewDialog({
  file,
  open,
  onOpenChange,
  onPrevious,
  onNext,
  positionLabel,
}: FilePreviewDialogProps) {
  const [downloading, setDownloading] = useState(false);

  if (!file) {
    return null;
  }

  const previewable = isPreviewable(file.extension);
  const isPdf = file.extension.toLowerCase() === "pdf";
  const previewUrl = `${API_BASE_URL}/api/files/${file.id}/preview`;
  const extractionLabel =
    file.extraction_status &&
    file.extraction_status in EXTRACTION_LABELS
      ? EXTRACTION_LABELS[file.extraction_status as ExtractionStatus]
      : null;

  async function handleDownload() {
    if (!file) {
      return;
    }
    setDownloading(true);
    try {
      const blob = await apiDownload(`/api/files/${file.id}/download`);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.display_filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat mengunduh berkas.",
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92vh] max-w-6xl flex-col gap-0 overflow-hidden p-0">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4 pr-14">
          <div className="min-w-0">
            <DialogTitle className="truncate text-base">
              {file.display_filename}
            </DialogTitle>
            <DialogDescription className="mt-0.5 truncate text-xs">
              {file.course_name ?? "Tanpa mata kuliah"}
              {file.folder_name ? ` · ${file.folder_name}` : ""}
              {file.original_filename !== file.display_filename
                ? ` · Asli: ${file.original_filename}`
                : ""}
            </DialogDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onPrevious && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onPrevious}
                aria-label="Berkas sebelumnya"
              >
                <ChevronLeft className="size-4" aria-hidden />
                Sebelumnya
              </Button>
            )}
            {positionLabel && (
              <span className="text-xs text-zinc-500">{positionLabel}</span>
            )}
            {onNext && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onNext}
                aria-label="Berkas berikutnya"
              >
                Berikutnya
                <ChevronRight className="size-4" aria-hidden />
              </Button>
            )}
            {previewable && (
              <Button variant="secondary" size="sm" asChild>
                <a href={previewUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" aria-hidden />
                  Tab baru
                </a>
              </Button>
            )}
            <Button size="sm" onClick={() => void handleDownload()} disabled={downloading}>
              <Download className="size-4" aria-hidden />
              {downloading ? "Mengunduh..." : "Unduh"}
            </Button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-h-0 bg-zinc-100 p-3">
            {previewable ? (
              isPdf ? (
                <iframe
                  src={previewUrl}
                  title={`Pratinjau ${file.display_filename}`}
                  className="h-full w-full rounded-lg border border-zinc-200 bg-white"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={`Pratinjau ${file.display_filename}`}
                  className="mx-auto h-full w-auto max-w-full rounded-lg border border-zinc-200 bg-white object-contain"
                />
              )
            ) : (
              <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center">
                <FileWarning className="size-8 text-zinc-400" aria-hidden />
                <div>
                  <p className="font-medium text-zinc-800">
                    Pratinjau belum tersedia untuk format .{file.extension}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    Unduh berkas untuk membukanya di aplikasi yang sesuai. Tidak
                    ada pratinjau palsu yang ditampilkan.
                  </p>
                </div>
                <Button variant="secondary" onClick={() => void handleDownload()}>
                  <Download className="size-4" aria-hidden />
                  Unduh berkas
                </Button>
              </div>
            )}
          </div>

          <aside className="min-h-0 overflow-y-auto border-t border-zinc-200 bg-white p-5 lg:border-l lg:border-t-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-800">
              <Info className="size-4" aria-hidden />
              Informasi berkas
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Mata kuliah
                </dt>
                <dd className="mt-1 text-zinc-800">
                  {file.course_name ?? "Tanpa mata kuliah"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Jenis dokumen
                </dt>
                <dd className="mt-1 text-zinc-800">
                  {documentTypeLabel(file.document_type)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Ukuran
                </dt>
                <dd className="mt-1 text-zinc-800">
                  {formatBytes(file.file_size)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Diunggah
                </dt>
                <dd className="mt-1 text-zinc-800">
                  {formatDateTime(file.uploaded_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Ekstensi
                </dt>
                <dd className="mt-1">
                  <Badge variant="outline">{file.extension.toUpperCase()}</Badge>
                </dd>
              </div>
              {extractionLabel && (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Ekstraksi teks
                  </dt>
                  <dd className="mt-1 text-zinc-800">{extractionLabel}</dd>
                </div>
              )}
              {file.topic && (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Topik
                  </dt>
                  <dd className="mt-1 text-zinc-800">{file.topic}</dd>
                </div>
              )}
            </dl>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}
