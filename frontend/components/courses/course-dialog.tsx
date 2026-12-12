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
import type { Course, Semester } from "@/types/course";

const DEFAULT_COURSE_COLOR = "#c93a2e";

function hslToHex(hue: number, lightnessPercent: number) {
  const h = ((hue % 360) + 360) % 360;
  const saturation = 0.68;
  const lightness = lightnessPercent / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const match = lightness - chroma / 2;
  const [r, g, b] =
    h < 60
      ? [chroma, x, 0]
      : h < 120
        ? [x, chroma, 0]
        : h < 180
          ? [0, chroma, x]
          : h < 240
            ? [0, x, chroma]
            : h < 300
              ? [x, 0, chroma]
              : [chroma, 0, x];

  return `#${[r, g, b]
    .map((value) =>
      Math.round((value + match) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function hslFromHex(hex: string) {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { hue: 6, lightness: 48 };

  const [r, g, b] = [0, 2, 4].map(
    (index) => parseInt(clean.slice(index, index + 2), 16) / 255,
  );
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  const hue = delta === 0
    ? 0
    : max === r
      ? 60 * (((g - b) / delta) % 6)
      : max === g
        ? 60 * ((b - r) / delta + 2)
        : 60 * ((r - g) / delta + 4);
  return {
    hue: Math.round((hue + 360) % 360),
    lightness: Math.max(24, Math.min(76, Math.round(lightness * 100))),
  };
}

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
  const [description, setDescription] = useState(course?.description ?? "");
  const [color, setColor] = useState(course?.color ?? DEFAULT_COURSE_COLOR);
  const [initialColor] = useState(() =>
    hslFromHex(course?.color ?? DEFAULT_COURSE_COLOR),
  );
  const [hue, setHue] = useState(initialColor.hue);
  const [lightness, setLightness] = useState(initialColor.lightness);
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
      <DialogContent className="liquid-glass-panel">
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
              <SelectTrigger
                id="course-semester"
                className="liquid-glass-control"
              >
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

          <div className="space-y-1.5">
            <Label htmlFor="course-name">Nama mata kuliah</Label>
            <Input
              id="course-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Kalkulus I"
              className="liquid-glass-control"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="course-description">Deskripsi (opsional)</Label>
            <Textarea
              id="course-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ringkasan singkat mata kuliah"
              className="liquid-glass-control"
            />
          </div>

          <div
            className="liquid-glass-inset rounded-xl p-4"
            role="group"
            aria-labelledby="course-color-label"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <Label
                id="course-color-label"
                className="text-sm font-medium text-fg"
              >
                Warna mata kuliah
              </Label>
              <output
                htmlFor="course-color-hue course-color-lightness"
                className="inline-flex items-center gap-2 rounded-lg border border-white/80 bg-white/50 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wide text-fg-secondary"
              >
                <span
                  className="size-3 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: color }}
                  aria-hidden
                />
                {color}
              </output>
            </div>
            <div className="space-y-4">
              <label htmlFor="course-color-hue" className="block space-y-2">
                <span className="block text-xs font-medium text-fg-muted">
                  Rona
                </span>
                <input
                  id="course-color-hue"
                  type="range"
                  min="0"
                  max="359"
                  value={hue}
                  onChange={(event) => {
                    const nextHue = Number(event.target.value);
                    setHue(nextHue);
                    setColor(hslToHex(nextHue, lightness));
                  }}
                  aria-label="Pilih rona warna mata kuliah"
                  className="course-color-slider"
                />
              </label>
              <label
                htmlFor="course-color-lightness"
                className="block space-y-2"
              >
                <span className="block text-xs font-medium text-fg-muted">
                  Terang–gelap
                </span>
                <input
                  id="course-color-lightness"
                  type="range"
                  min="24"
                  max="76"
                  value={lightness}
                  onChange={(event) => {
                    const nextLightness = Number(event.target.value);
                    setLightness(nextLightness);
                    setColor(hslToHex(hue, nextLightness));
                  }}
                  aria-label="Atur terang atau gelap warna mata kuliah"
                  aria-valuetext={`${lightness}% terang`}
                  className="course-color-slider course-color-lightness-slider"
                  style={{
                    background: `linear-gradient(90deg, hsl(${hue} 68% 24%), hsl(${hue} 68% 76%))`,
                  }}
                />
                <span className="flex justify-between text-[11px] text-fg-muted">
                  <span>Gelap</span>
                  <span>Terang</span>
                </span>
              </label>
            </div>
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
