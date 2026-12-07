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
import type { Course, CourseList } from "@/types/course";
import type { FileItem, Folder } from "@/types/file";

interface RenameFileDialogProps {
  file: FileItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function RenameFileDialog({
  file,
  open,
  onOpenChange,
  onSaved,
}: RenameFileDialogProps) {
  const [name, setName] = useState(file.display_filename);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      await apiFetch<FileItem>(`/api/files/${file.id}`, {
        method: "PATCH",
        body: JSON.stringify({ display_filename: name }),
      });
      toast.success("Nama berkas diperbarui.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Tidak dapat mengubah nama berkas.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ubah nama berkas</DialogTitle>
          <DialogDescription>
            Nama asli <span className="font-medium">{file.original_filename}</span>{" "}
            tetap disimpan. Ekstensi .{file.extension} harus dipertahankan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="file-display-name">Nama tampilan</Label>
            <Input
              id="file-display-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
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
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface MoveFileDialogProps {
  file: FileItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function MoveFileDialog({
  file,
  open,
  onOpenChange,
  onSaved,
}: MoveFileDialogProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [courseId, setCourseId] = useState(
    file.course_id !== null ? String(file.course_id) : "none",
  );
  const [folderId, setFolderId] = useState(
    file.folder_id !== null ? String(file.folder_id) : "none",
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

  function handleCourseChange(value: string) {
    setCourseId(value);
    setFolderId("none");
    if (value === "none") {
      setFolders([]);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      await apiFetch<FileItem>(`/api/files/${file.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          course_id: courseId === "none" ? null : Number(courseId),
          folder_id: folderId === "none" ? null : Number(folderId),
        }),
      });
      toast.success("Berkas dipindahkan.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Tidak dapat memindahkan berkas.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pindahkan berkas</DialogTitle>
          <DialogDescription>
            Pilih mata kuliah dan folder tujuan untuk{" "}
            <span className="font-medium">{file.display_filename}</span>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="move-course">Mata kuliah</Label>
            <Select value={courseId} onValueChange={handleCourseChange}>
              <SelectTrigger id="move-course">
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
            <Label htmlFor="move-folder">Folder</Label>
            <Select
              value={folderId}
              onValueChange={setFolderId}
              disabled={courseId === "none"}
            >
              <SelectTrigger id="move-folder">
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

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Memindahkan..." : "Pindahkan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
