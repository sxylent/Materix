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
import { toast } from "sonner";

import { FileIcon } from "@/components/files/file-icon";
import { EXTRACTION_LABELS } from "@/components/files/extraction-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { API_BASE_URL, apiFetch } from "@/lib/api";
import { extensionOf } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Course, CourseList } from "@/types/course";
import type { Folder, UploadResponse, UploadResult } from "@/types/file";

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

    const request = new XMLHttpRequest();
    request.open("POST", `${API_BASE_URL}/api/files/upload`);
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

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="upload-course">Mata kuliah tujuan</Label>
            <Select value={courseId} onValueChange={handleCourseChange}>
              <SelectTrigger id="upload-course">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  Tanpa mata kuliah (tinjau nanti)
                </SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={String(course.id)}>
                    {course.course_name} · {course.course_code}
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
              <SelectTrigger id="upload-folder">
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
            "flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors",
            dragging
              ? "border-indigo-400 bg-indigo-50/60"
              : "border-zinc-300 bg-zinc-50/60",
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <UploadCloud className="size-6" aria-hidden />
          </span>
          <p className="mt-4 text-sm font-semibold text-zinc-900">
            Tarik dan lepas berkas di sini
          </p>
          <p className="mt-1 max-w-md text-sm text-zinc-500">
            Mendukung PDF, DOCX, PPTX, XLSX, TXT, Markdown, dan gambar. Batas
            ukuran mengikuti konfigurasi backend.
          </p>
          <Button
            variant="secondary"
            className="mt-4"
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
          <div className="space-y-2" aria-live="polite">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-zinc-700">Mengunggah berkas...</span>
              <span className="text-zinc-500">{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-700">
                {files.length} berkas siap diunggah
              </p>
              <Button
                variant="ghost"
                size="sm"
                disabled={uploading}
                onClick={() => setFiles([])}
                className="text-zinc-500"
              >
                Kosongkan
              </Button>
            </div>

            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                  className="flex items-center gap-3 px-3 py-2.5"
                >
                  <FileIcon extension={extensionOf(file.name)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-800">
                      {file.name}
                    </p>
                    <p className="text-xs text-zinc-500">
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
                    <Trash2 className="size-4 text-zinc-500" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2">
              {hasDuplicates ? (
                <Button
                  disabled={uploading}
                  onClick={() => upload(true)}
                >
                  <UploadCloud className="size-4" aria-hidden />
                  {uploading
                    ? "Mengunggah..."
                    : `Tetap unggah ${files.length} duplikat`}
                </Button>
              ) : (
                <Button disabled={uploading} onClick={() => upload(false)}>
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
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
            Berkas dengan isi identik sudah ada di akun Anda. Pilih{" "}
            <span className="font-medium">Tetap unggah duplikat</span> bila Anda
            memang ingin menyimpannya lagi, atau hapus dari daftar.
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-700">Hasil unggahan</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setResults([])}
                className="text-zinc-500"
              >
                Bersihkan
              </Button>
            </div>

            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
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
                      <p className="truncate text-sm font-medium text-zinc-800">
                        {result.original_filename}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {label}
                        {result.status === "duplicate" &&
                          result.duplicate_of !== null &&
                          ` · sama dengan berkas #${result.duplicate_of}`}
                        {result.status === "rejected" && result.error
                          ? ` · ${result.error}`
                          : ""}
                        {result.status === "uploaded" &&
                        result.file?.extraction_status
                          ? ` · ${EXTRACTION_LABELS[result.file.extraction_status]}`
                          : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
