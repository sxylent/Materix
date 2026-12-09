"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, apiFetch } from "@/lib/api";
import { DOCUMENT_TYPE_OPTIONS } from "@/lib/classification";
import type { Course, CourseList } from "@/types/course";
import type { ClassificationResult } from "@/types/classification";

interface ClassificationDialogProps {
  result: ClassificationResult;
  mode: "accept" | "edit";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function ClassificationDialog({
  result,
  mode,
  open,
  onOpenChange,
  onSaved,
}: ClassificationDialogProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState(
    result.suggested_course_id !== null
      ? String(result.suggested_course_id)
      : "none",
  );
  const [topic, setTopic] = useState(result.suggested_topic ?? "");
  const [documentType, setDocumentType] = useState(
    result.suggested_document_type ?? "other",
  );
  const [filename, setFilename] = useState(
    result.suggested_filename ?? result.display_filename,
  );
  const [submitting, setSubmitting] = useState(false);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    const parsedCourseId = courseId === "none" ? null : Number(courseId);
    const trimmedTopic = topic.trim() ? topic.trim() : null;
    const trimmedFilename = filename.trim();

    try {
      if (mode === "accept") {
        await apiFetch<ClassificationResult>(
          `/api/classification/${result.id}/accept`,
          {
            method: "POST",
            body: JSON.stringify({
              course_id: parsedCourseId,
              topic: trimmedTopic,
              document_type: documentType,
              filename: trimmedFilename,
              apply_to_file: true,
            }),
          },
        );
        toast.success("Rekomendasi diterapkan ke berkas.");
      } else {
        await apiFetch<ClassificationResult>(
          `/api/classification/${result.id}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              suggested_course_id: parsedCourseId,
              suggested_topic: trimmedTopic,
              suggested_document_type: documentType,
              suggested_filename: trimmedFilename,
            }),
          },
        );
        toast.success("Rekomendasi diperbarui. Tinjau lalu terima bila sesuai.");
      }
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat menyimpan rekomendasi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "accept"
              ? "Terima rekomendasi"
              : "Edit rekomendasi"}
          </DialogTitle>
          <DialogDescription>
            {mode === "accept"
              ? "Nilai berikut akan diterapkan ke berkas setelah Anda menyimpan. Nama fisik berkas tidak diubah."
              : "Perubahan hanya mengubah rekomendasi, belum diterapkan ke berkas. Terima setelah yakin."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="classification-course">Mata kuliah</Label>
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger id="classification-course">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tanpa mata kuliah</SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={String(course.id)}>
                    {course.course_name} · {course.course_code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="classification-topic">Topik</Label>
            <Input
              id="classification-topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="Misalnya Integral Parsial"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="classification-type">Jenis dokumen</Label>
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger id="classification-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DOCUMENT_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="classification-filename">Nama berkas</Label>
            <Input
              id="classification-filename"
              required
              value={filename}
              onChange={(event) => setFilename(event.target.value)}
            />
            <p className="text-xs text-fg-muted">
              Ekstensi .{result.display_filename.split(".").pop()} harus
              dipertahankan.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Menyimpan..."
                : mode === "accept"
                  ? "Terima dan terapkan"
                  : "Simpan perubahan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
