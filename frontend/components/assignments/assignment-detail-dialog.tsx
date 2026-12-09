"use client";

import { Calendar, Loader2, Paperclip, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toast } from "sonner";

import { FileIcon } from "@/components/files/file-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, assignmentsApi, filesApi } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import type { AssignmentDetail } from "@/types/assignment";
import type { FileItem } from "@/types/file";

interface AssignmentDetailDialogProps {
  assignmentId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged?: () => void;
}

const priorityLabels: Record<string, string> = {
  high: "Tinggi",
  medium: "Sedang",
  low: "Rendah",
};

const statusLabels: Record<string, string> = {
  not_started: "Belum dimulai",
  in_progress: "Dikerjakan",
  completed: "Selesai",
};

export function AssignmentDetailDialog({
  assignmentId,
  open,
  onOpenChange,
  onChanged,
}: AssignmentDetailDialogProps) {
  const [detail, setDetail] = useState<AssignmentDetail | null>(null);
  const [availableFiles, setAvailableFiles] = useState<FileItem[]>([]);
  const [selectedFileId, setSelectedFileId] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const detailRes = await assignmentsApi.getDetail(assignmentId);
        const filesRes = await filesApi.list({
          course_id: detailRes.course_id,
          page_size: 100,
        });
        if (cancelled) return;
        setDetail(detailRes);
        setAvailableFiles(filesRes.items);
        setSelectedFileId("");
      } catch (caught) {
        if (cancelled) return;
        setError(
          caught instanceof ApiError
            ? caught.message
            : "Tidak dapat memuat detail tugas.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [assignmentId, open]);

  async function handleAttach() {
    if (!detail || !selectedFileId) return;
    setBusy(true);
    try {
      await assignmentsApi.attachFile(detail.id, Number(selectedFileId));
      toast.success("Berkas dilampirkan ke tugas.");
      const updated = await assignmentsApi.getDetail(detail.id);
      setDetail(updated);
      setSelectedFileId("");
      onChanged?.();
    } catch (caught) {
      toast.error(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat melampirkan berkas.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDetach(fileId: number) {
    if (!detail) return;
    setBusy(true);
    try {
      await assignmentsApi.detachFile(detail.id, fileId);
      toast.success("Berkas dilepas dari tugas.");
      const updated = await assignmentsApi.getDetail(detail.id);
      setDetail(updated);
      onChanged?.();
    } catch (caught) {
      toast.error(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat melepas berkas.",
      );
    } finally {
      setBusy(false);
    }
  }

  const attachedIds = new Set(detail?.files.map((file) => file.id) ?? []);
  const candidates = availableFiles.filter((file) => !attachedIds.has(file.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail tugas</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-indigo-600" aria-hidden />
          </div>
        ) : error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        ) : detail ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-zinc-900">
                {detail.title}
              </h3>
              {detail.description && (
                <p className="text-sm text-zinc-600 whitespace-pre-line">
                  {detail.description}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="outline">
                  {detail.course_code || detail.course_name || "Tanpa mata kuliah"}
                </Badge>
                <Badge
                  variant={
                    detail.priority === "high"
                      ? "danger"
                      : detail.priority === "medium"
                        ? "warning"
                        : "default"
                  }
                >
                  Prioritas {priorityLabels[detail.priority]}
                </Badge>
                <Badge
                  variant={
                    detail.status === "completed"
                      ? "success"
                      : detail.status === "in_progress"
                        ? "warning"
                        : "secondary"
                  }
                >
                  {statusLabels[detail.status]}
                </Badge>
              </div>
              <p className="flex items-center gap-1.5 text-sm text-zinc-600">
                <Calendar className="size-4 text-zinc-400" aria-hidden />
                Tenggat{" "}
                {format(parseISO(detail.due_date), "d MMMM yyyy", {
                  locale: localeId,
                })}
              </p>
            </div>

            <div className="space-y-2 border-t border-zinc-200 pt-4">
              <div className="flex items-center gap-2">
                <Paperclip className="size-4 text-zinc-400" aria-hidden />
                <h4 className="text-sm font-semibold text-zinc-900">
                  Dokumen terlampir
                </h4>
              </div>

              {detail.files.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  Belum ada dokumen yang dilampirkan.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {detail.files.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center gap-2 rounded-lg border border-zinc-200 p-2"
                    >
                      <FileIcon extension={file.extension} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-900">
                          {file.display_filename}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {formatBytes(file.file_size)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Lepas ${file.display_filename}`}
                        disabled={busy}
                        onClick={() => void handleDetach(file.id)}
                      >
                        <X className="size-4" aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Select
                  value={selectedFileId}
                  onValueChange={setSelectedFileId}
                  disabled={busy || candidates.length === 0}
                >
                  <SelectTrigger className="sm:flex-1">
                    <SelectValue
                      placeholder={
                        candidates.length === 0
                          ? "Tidak ada berkas pada mata kuliah ini"
                          : "Pilih berkas untuk dilampirkan"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {candidates.map((file) => (
                      <SelectItem key={file.id} value={String(file.id)}>
                        {file.display_filename}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={() => void handleAttach()}
                  disabled={busy || !selectedFileId}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Plus className="size-4" aria-hidden />
                  )}
                  Lampirkan
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
