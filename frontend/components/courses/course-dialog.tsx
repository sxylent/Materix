"use client";

import { useState, type FormEvent } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Course, Semester } from "@/types/course";

export const COURSE_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

interface CourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  semesters: Semester[];
  defaultSemesterId?: number;
  course?: Course | null;
  onSaved: () => void;
}

export function CourseDialog({
  open,
  onOpenChange,
  semesters,
  defaultSemesterId,
  course,
  onSaved,
}: CourseDialogProps) {
  const editing = course != null;
  const initialSemesterId =
    course?.semester_id ?? defaultSemesterId ?? semesters[0]?.id;
  const [semesterId, setSemesterId] = useState(
    initialSemesterId ? String(initialSemesterId) : "",
  );
  const [name, setName] = useState(course?.course_name ?? "");
  const [code, setCode] = useState(course?.course_code ?? "");
  const [description, setDescription] = useState(course?.description ?? "");
  const [color, setColor] = useState(course?.color ?? COURSE_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!semesterId) {
      toast.error("Pilih semester terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    const payload = {
      semester_id: Number(semesterId),
      course_name: name,
      course_code: code,
      description: description.trim() === "" ? null : description,
      color,
    };

    try {
      if (editing) {
        await apiFetch<Course>(`/api/courses/${course.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch<Course>("/api/courses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      toast.success(editing ? "Mata kuliah diperbarui." : "Mata kuliah dibuat.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat menyimpan mata kuliah.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? "Ubah mata kuliah" : "Mata kuliah baru"}
          </DialogTitle>
          <DialogDescription>
            Mata kuliah menjadi tempat berkas akademik dikelompokkan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="course-semester">Semester</Label>
            <Select value={semesterId} onValueChange={setSemesterId}>
              <SelectTrigger id="course-semester">
                <SelectValue placeholder="Pilih semester" />
              </SelectTrigger>
              <SelectContent>
                {semesters.map((semester) => (
                  <SelectItem key={semester.id} value={String(semester.id)}>
                    {semester.name} · {semester.academic_year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="course-name">Nama mata kuliah</Label>
              <Input
                id="course-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Kalkulus I"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-code">Kode</Label>
              <Input
                id="course-code"
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="KAL-101"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="course-description">Deskripsi (opsional)</Label>
            <Textarea
              id="course-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ringkasan singkat mata kuliah"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-zinc-800">Warna</legend>
            <div className="flex flex-wrap gap-2">
              {COURSE_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setColor(option)}
                  aria-label={`Pilih warna ${option}`}
                  aria-pressed={color === option}
                  className={cn(
                    "size-8 rounded-full border-2 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600",
                    color === option
                      ? "scale-110 border-zinc-900"
                      : "border-transparent",
                  )}
                  style={{ backgroundColor: option }}
                />
              ))}
            </div>
          </fieldset>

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
