"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { FileIcon } from "@/components/files/file-icon";
import { EXTRACTION_LABELS } from "@/components/files/extraction-badge";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { API_BASE_URL, IS_RELATIVE_API, apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { extensionOf } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { documentTypeLabel } from "@/lib/classification";
import type { Course, CourseList } from "@/types/course";
import type { Folder, UploadResponse, UploadResult } from "@/types/file";
import type { ClassificationResult, ClassificationList } from "@/types/classification";
import type { ExtractionStatus } from "@/types/file";

const ACCEPTED_EXTENSIONS = [
  "pdf",
  "docx",
  "pptx",
  "xlsx",
  "txt",
  "md",
  "png",
  "jpg",
  "jpeg",
  "webp",
];

interface UploadDropzoneProps {
  defaultCourseId?: number;
  defaultFolderId?: number;
  onUploaded?: () => void;
}

interface UploadErrorEnvelope {
  error?: { message?: string };
}

export function UploadDropzone({
  defaultCourseId,
  defaultFolderId,
  onUploaded,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [courseId, setCourseId] = useState(
    defaultCourseId ? String(defaultCourseId) : "none",
  );
  const [folderId, setFolderId] = useState(
    defaultFolderId ? String(defaultFolderId) : "none",
  );
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<UploadResult[]>([]);

  useEffect(() => {
    let cancelled = false;
    apiFetch<CourseList>("/api/courses?page_size=100")
      .then((data) => {
        if (!cancelled) {
          setCourses(data.items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("Tidak dapat memuat daftar mata kuliah.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (courseId === "none") {
      return;
    }

    let cancelled = false;
    apiFetch<Folder[]>(`/api/folders?course_id=${courseId}`)
      .then((data) => {
        if (!cancelled) {
          setFolders(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("Tidak dapat memuat daftar folder.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  function addFiles(incoming: FileList | null) {
    if (!incoming) {
      return;
    }

    const all = Array.from(incoming);
    const accepted = all.filter((file) =>
      ACCEPTED_EXTENSIONS.includes(extensionOf(file.name)),
    );
    const rejectedCount = all.length - accepted.length;

    if (rejectedCount > 0) {
      toast.error(
        `${rejectedCount} berkas tidak didukung dan tidak ditambahkan.`,
      );
    }

    setFiles((current) => {
      const existing = new Set(
        current.map((file) => `${file.name}:${file.size}:${file.lastModified}`),
      );
      const unique = accepted.filter(
        (file) => !existing.has(`${file.name}:${file.size}:${file.lastModified}`),
      );
      return [...current, ...unique];
    });
  }

  function handleCourseChange(value: string) {
    setCourseId(value);
    setFolderId("none");
    if (value === "none") {
      setFolders([]);
    }
  }

  function upload(force: boolean) {
    if (files.length === 0) {
      return;
    }

    const form = new FormData();
    for (const file of files) {
      form.append("files", file);
    }
    if (courseId !== "none") {
      form.append("course_id", courseId);
    }
    if (folderId !== "none") {
      form.append("folder_id", folderId);
    }
    if (force) {
      form.append("force", "true");
    }

    setUploading(true);
    setProgress(0);
    setResults([]);

    const uploadUrl = IS_RELATIVE_API ? "/api/files/upload" : `${API_BASE_URL}/api/files/upload`;
    const request = new XMLHttpRequest();
    request.open("POST", uploadUrl);
    request.withCredentials = true;

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onload = () => {
      setUploading(false);
      setProgress(100);

      let payload: (UploadResponse & UploadErrorEnvelope) | null = null;
      try {
        payload = JSON.parse(request.responseText) as UploadResponse &
          UploadErrorEnvelope;
      } catch {
        payload = null;
      }

      if (request.status >= 200 && request.status < 300 && payload?.results) {
        setResults(payload.results);

        const duplicateIndexes = new Set<number>();
        payload.results.forEach((result, index) => {
          if (result.status === "duplicate") {
            duplicateIndexes.add(index);
          }
        });
        setFiles((current) =>
          current.filter((_, index) => duplicateIndexes.has(index)),
        );

        const uploadedCount = payload.results.filter(
          (result) => result.status === "uploaded",
        ).length;
        const duplicateCount = duplicateIndexes.size;
        const rejectedCount = payload.results.filter(
          (result) => result.status === "rejected",
        ).length;

        if (uploadedCount > 0) {
          toast.success(`${uploadedCount} berkas berhasil diunggah.`);
        }
        if (duplicateCount > 0) {
          toast.warning(
            `${duplicateCount} berkas terdeteksi duplikat. Tinjau sebelum melanjutkan.`,
          );
        }
        if (rejectedCount > 0) {
          toast.error(`${rejectedCount} berkas ditolak.`);
        }
        if (uploadedCount > 0) {
          onUploaded?.();
          // Dispatch custom event to trigger SmartOrganizerCollapsed refresh
          window.dispatchEvent(
            new CustomEvent("materix:classification-refresh", {
              detail: {
                fileIds: payload.results
                  .filter((result) => result.status === "uploaded" && result.file)
                  .map((result) => result.file!.id),
              },
            }),
          );
          loadClassification();
        }
        return;
      }

      toast.error(
        payload?.error?.message ??
          "Unggahan gagal diproses. Periksa koneksi backend.",
      );
    };

    request.onerror = () => {
      setUploading(false);
      toast.error("Tidak dapat terhubung ke server saat mengunggah.");
    };

    request.send(form);
  }

  const hasDuplicates = results.some((result) => result.status === "duplicate");
  const [classificationResults, setClassificationResults] = useState<ClassificationResult[]>([]);
  const [showClassification, setShowClassification] = useState(false);

  async function loadClassification() {
    if (files.length === 0) return;
    try {
      const data = await apiFetch<ClassificationList>(
        `/api/classification/pending?course_id=${courseId !== "none" ? courseId : undefined}`
      );
      setClassificationResults(data.items);
      setShowClassification(true);
    } catch {
      toast.error("Tidak dapat memuat rekomendasi klasifikasi.");
    }
  }

  return (
    <div className="liquid-glass-panel rounded-2xl p-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="upload-course">Mata kuliah tujuan</Label>
            <Select value={courseId} onValueChange={handleCourseChange}>
              <SelectTrigger id="upload-course" className="liquid-glass-control">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  Tanpa mata kuliah (tinjau nanti)
                </SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={String(course.id)}>
                    {course.course_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="upload-folder">Folder tujuan</Label>
            <Select
              value={folderId}
              onValueChange={setFolderId}
              disabled={courseId === "none"}
            >
              <SelectTrigger id="upload-folder" className="liquid-glass-control">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tanpa folder</SelectItem>
                {folders.map((folder) => (
                  <SelectItem key={folder.id} value={String(folder.id)}>
                    {folder.folder_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={cn(
            "liquid-glass-inset liquid-glass-inset-hover flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
            dragging
              ? "border-coral-400 bg-coral-50/60"
              : "border-border-strong bg-surface-tint/60",
          )}
        >
          <p className="mt-3 text-sm font-semibold text-fg">
            Tarik dan lepas berkas di sini
          </p>
          <p className="mt-1 max-w-md text-sm text-fg-muted">
            Mendukung PDF, DOCX, PPTX, XLSX, TXT, Markdown, dan gambar.
          </p>
          <Button
            variant="default"
            className="mt-4 liquid-glass-interactive"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <FileUp className="size-4" aria-hidden />
            Pilih berkas
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(
              ",",
            )}
            className="hidden"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>

        {uploading && (
          <div className="space-y-2 liquid-glass-inset rounded-xl p-3" aria-live="polite">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-fg-secondary">Mengunggah berkas...</span>
              <span className="text-fg-muted">{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-fg-secondary">
                {files.length} berkas siap diunggah
              </p>
              <Button
                variant="ghost"
                size="sm"
                disabled={uploading}
                onClick={() => setFiles([])}
                className="text-fg-muted"
              >
                Kosongkan
              </Button>
            </div>

            <ul className="divide-y divide-border rounded-lg border border-border liquid-glass-inset">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                  className="flex items-center gap-3 px-3 py-2.5"
                >
                  <FileIcon extension={extensionOf(file.name)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fg">
                      {file.name}
                    </p>
                    <p className="text-xs text-fg-muted">
                      {formatBytes(file.size)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={uploading}
                    aria-label={`Hapus ${file.name} dari daftar`}
                    onClick={() =>
                      setFiles((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    <Trash2 className="size-4 text-fg-muted" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2">
              {hasDuplicates ? (
                <Button
                  disabled={uploading}
                  onClick={() => upload(true)}
                  className="liquid-glass-interactive"
                >
                  <UploadCloud className="size-4" aria-hidden />
                  {uploading
                    ? "Mengunggah..."
                    : `Tetap unggah ${files.length} duplikat`}
                </Button>
              ) : (
                <Button disabled={uploading} onClick={() => upload(false)} className="liquid-glass-interactive">
                  <UploadCloud className="size-4" aria-hidden />
                  {uploading
                    ? "Mengunggah..."
                    : `Unggah ${files.length} berkas`}
                </Button>
              )}
            </div>
          </div>
        )}

        {hasDuplicates && !uploading && (
          <div className="liquid-glass-inset rounded-xl p-3 text-xs text-amber-800 border border-amber-200 bg-amber-50/50">
            Berkas dengan isi identik sudah ada di akun Anda. Pilih{" "}
            <span className="font-medium">Tetap unggah duplikat</span> bila Anda
            memang ingin menyimpannya lagi, atau hapus dari daftar.
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-fg-secondary">Hasil unggahan</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setResults([])}
                className="text-fg-muted"
              >
                Bersihkan
              </Button>
            </div>

            <ul className="divide-y divide-border rounded-lg border border-border liquid-glass-inset">
              {results.map((result, index) => {
                const Icon =
                  result.status === "uploaded"
                    ? CheckCircle2
                    : result.status === "duplicate"
                      ? AlertTriangle
                      : XCircle;
                const tone =
                  result.status === "uploaded"
                    ? "text-emerald-600"
                    : result.status === "duplicate"
                      ? "text-amber-600"
                      : "text-red-600";
                const label =
                  result.status === "uploaded"
                    ? "Terunggah"
                    : result.status === "duplicate"
                      ? "Duplikat"
                      : "Ditolak";

                return (
                  <li
                    key={`${result.original_filename}-${index}`}
                    className="flex items-start gap-3 px-3 py-2.5"
                  >
                    <Icon className={cn("mt-0.5 size-4 shrink-0", tone)} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fg">
                        {result.original_filename}
                      </p>
                      <p className="text-xs text-fg-muted">
                        {label}
                        {result.status === "duplicate" &&
                          result.duplicate_of !== null &&
                          ` · sama dengan berkas #${result.duplicate_of}`}
                        {result.status === "rejected" && result.error
                          ? ` · ${result.error}`
                          : ""}
                        {result.status === "uploaded" &&
                        result.file?.extraction_status &&
                        (result.file.extraction_status as ExtractionStatus) &&
                        ` · ${EXTRACTION_LABELS[result.file.extraction_status as ExtractionStatus]}`}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {showClassification && (
          <div className="mt-4 liquid-glass-inset liquid-glass-inset-hover rounded-xl p-4 border border-coral-200 bg-coral-50/60">
            <p className="text-sm font-medium uppercase tracking-wide text-coral-800">Rekomendasi Klasifikasi</p>
            <p className="mt-2 text-sm text-fg-secondary">
              {files.length} berkas terbaru terdeteksi. Review rekomendasi di bawah ini.
            </p>
            <div className="space-y-3 mt-3">
              {classificationResults.slice(0, 3).map((result) => (
                <div key={result.id} className="flex items-start gap-3">
                  <FileIcon extension={result.display_filename.split(".").pop() ?? ""} className="size-4" />
                  <div className="min-w-0">
                    <p className="font-medium text-fg truncate">
                      {result.original_filename}
                    </p>
                    <p className="text-xs text-fg-muted">
                      {result.suggested_course_name ?? "Pilih manual"} •
                      {result.suggested_topic ?? "Belum terdeteksi"} •
                      {documentTypeLabel(result.suggested_document_type)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => router.push("/files")}
                    className="text-coral-600 text-sm"
                  >
                    Lihat
                  </Button>
                </div>
              ))}
              {classificationResults.length > 3 && (
                <p className="text-xs text-fg-muted">
                  +{classificationResults.length - 3} rekomendasi lainnya
                </p>
              )}
            </div>
          </div>
        )}
      </div>
  );
}
