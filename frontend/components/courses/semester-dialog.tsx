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
import { ApiError, apiFetch } from "@/lib/api";
import type { Semester } from "@/types/course";

interface SemesterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  semester?: Semester | null;
  onSaved: () => void;
}

export function SemesterDialog({
  open,
  onOpenChange,
  semester,
  onSaved,
}: SemesterDialogProps) {
  const editing = semester != null;
  const [name, setName] = useState(semester?.name ?? "");
  const [academicYear, setAcademicYear] = useState(
    semester?.academic_year ?? "",
  );
  const [term, setTerm] = useState(semester?.term ?? "ganjil");
  const [isActive, setIsActive] = useState(semester?.is_active ?? false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    const payload = {
      name,
      academic_year: academicYear,
      term,
      is_active: isActive,
    };

    try {
      if (editing) {
        await apiFetch<Semester>(`/api/semesters/${semester.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch<Semester>("/api/semesters", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      toast.success(editing ? "Semester diperbarui." : "Semester dibuat.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat menyimpan semester.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="liquid-glass-panel">
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah semester" : "Semester baru"}</DialogTitle>
          <DialogDescription>
            Semester mengelompokkan mata kuliah berdasarkan tahun akademik dan
            periode.
          </DialogDescription>
        </DialogHeader>

        <form id="semester-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="semester-name">Nama semester</Label>
            <Input
              id="semester-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Semester Ganjil"
              className="liquid-glass-control"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="semester-year">Tahun akademik</Label>
            <Input
              id="semester-year"
              required
              value={academicYear}
              onChange={(event) => setAcademicYear(event.target.value)}
              placeholder="2026/2027"
              className="liquid-glass-control"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="semester-term">Periode</Label>
            <Select value={term} onValueChange={setTerm}>
              <SelectTrigger
                id="semester-term"
                className="liquid-glass-control"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ganjil">Ganjil</SelectItem>
                <SelectItem value="genap">Genap</SelectItem>
                <SelectItem value="pendek">Semester pendek</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <label className="liquid-glass-inset flex items-start gap-2 rounded-lg p-3 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="mt-0.5 size-4 accent-brand"
            />
            <span>
              <span className="block font-medium text-fg">
                Jadikan semester aktif
              </span>
              <span className="block text-xs text-fg-muted">
                Semester aktif lain akan dinonaktifkan.
              </span>
            </span>
          </label>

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
