"use client";

import { Check, Pencil, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ClassificationDialog } from "@/components/classification/classification-dialog";
import { FileIcon } from "@/components/files/file-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ApiError, apiFetch } from "@/lib/api";
import {
  CONFIDENCE_LABELS,
  CONFIDENCE_VARIANTS,
  documentTypeLabel,
  formatSignalScore,
  METHOD_LABELS,
} from "@/lib/classification";
import type { ClassificationResult } from "@/types/classification";

interface ClassificationCardProps {
  result: ClassificationResult;
  onChanged: () => void;
}

export function ClassificationCard({
  result,
  onChanged,
}: ClassificationCardProps) {
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const confidence = result.confidence_label;
  const keywords = result.explanation?.course?.matched_keywords ?? [];
  const typeSignals = result.explanation?.document_type?.signals ?? [];

  async function handleReject() {
    setRejecting(true);
    try {
      await apiFetch<ClassificationResult>(
        `/api/classification/${result.id}/reject`,
        { method: "POST" },
      );
      toast.success("Rekomendasi ditolak. Berkas tidak diubah.");
      setRejectOpen(false);
      onChanged();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat menolak rekomendasi.",
      );
    } finally {
      setRejecting(false);
    }
  }

  return (
    <>
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileIcon
                extension={result.display_filename.split(".").pop() ?? ""}
              />
              <div className="min-w-0">
                <p className="truncate font-semibold text-zinc-900">
                  {result.display_filename}
                </p>
                <p className="truncate text-xs text-zinc-500">
                  Asli: {result.original_filename}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {confidence && (
                <Badge variant={CONFIDENCE_VARIANTS[confidence]}>
                  {CONFIDENCE_LABELS[confidence]}
                </Badge>
              )}
              <Badge variant="outline">
                {METHOD_LABELS[result.classification_method] ??
                  result.classification_method}
              </Badge>
              <Badge variant="secondary" title="Skor sinyal, bukan probabilitas">
                Skor sinyal {formatSignalScore(result.score)}
              </Badge>
            </div>
          </div>

          <div className="grid gap-3 rounded-lg bg-zinc-50 p-3 text-sm ring-1 ring-inset ring-zinc-200 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Mata kuliah
              </p>
              <p className="mt-1 font-medium text-zinc-800">
                {result.suggested_course_name ?? "Pilih manual"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Topik
              </p>
              <p className="mt-1 font-medium text-zinc-800">
                {result.suggested_topic ?? "Belum terdeteksi"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Jenis dokumen
              </p>
              <p className="mt-1 font-medium text-zinc-800">
                {documentTypeLabel(result.suggested_document_type)}
              </p>
            </div>
          </div>

          {result.suggested_filename &&
            result.suggested_filename !== result.display_filename && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 px-3 py-2">
                <p className="text-xs font-medium uppercase tracking-wide text-indigo-700">
                  Nama yang disarankan
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-indigo-900">
                  {result.suggested_filename}
                </p>
              </div>
            )}

          {result.explanation?.course?.reason && (
            <p className="text-sm leading-relaxed text-zinc-600">
              {result.explanation.course.reason}
            </p>
          )}

          {(keywords.length > 0 || typeSignals.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((keyword) => (
                <Badge key={keyword.keyword} variant="outline">
                  <Sparkles className="size-3" aria-hidden />
                  {keyword.keyword}
                  {keyword.count > 1 ? ` ×${keyword.count}` : ""}
                </Badge>
              ))}
              {typeSignals.map((signal) => (
                <Badge key={signal} variant="secondary">
                  {signal}
                </Badge>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4">
            <Button size="sm" onClick={() => setAcceptOpen(true)}>
              <Check className="size-4" aria-hidden />
              Terima
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="size-4" aria-hidden />
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => setRejectOpen(true)}
            >
              <X className="size-4" aria-hidden />
              Tolak
            </Button>
            <p className="ml-auto text-xs text-zinc-500">
              Berkas tidak dipindahkan tanpa persetujuan.
            </p>
          </div>
        </CardContent>
      </Card>

      {acceptOpen && (
        <ClassificationDialog
          result={result}
          mode="accept"
          open
          onOpenChange={(open) => {
            if (!open) {
              setAcceptOpen(false);
            }
          }}
          onSaved={onChanged}
        />
      )}

      {editOpen && (
        <ClassificationDialog
          result={result}
          mode="edit"
          open
          onOpenChange={(open) => {
            if (!open) {
              setEditOpen(false);
            }
          }}
          onSaved={onChanged}
        />
      )}

      <ConfirmDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Tolak rekomendasi?"
        description="Rekomendasi akan ditandai ditolak. Berkas tidak dipindahkan, nama, dan jenis dokumennya tidak diubah."
        confirmLabel={rejecting ? "Menolak..." : "Tolak rekomendasi"}
        destructive
        onConfirm={() => void handleReject()}
      />
    </>
  );
}
