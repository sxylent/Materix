"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBytes } from "@/lib/format";
import type { Course } from "@/types/course";

interface CourseCardProps {
  course: Course;
  onEdit: (course: Course) => void;
  onDelete: (course: Course) => void;
}

export function CourseCard({ course, onEdit, onDelete }: CourseCardProps) {
  return (
    <Card className="liquid-glass-panel relative overflow-hidden transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-warm-lg">
      <span
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: course.color }}
        aria-hidden
      />
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/courses/${course.id}`}
              className="block truncate text-sm font-semibold text-fg hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {course.course_name}
            </Link>
            <p className="mt-0.5 text-xs font-medium text-fg-muted">
              {course.semester_name}
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Aksi untuk ${course.course_name}`}
                className="rounded-md p-1.5 text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <MoreHorizontal className="size-4" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onEdit(course)}>
                <Pencil className="size-4" aria-hidden />
                Ubah
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onDelete(course)}>
                <Trash2 className="size-4" aria-hidden />
                Hapus
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {course.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-fg-muted">
            {course.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          <Badge variant="secondary">{course.file_count} berkas</Badge>
          <Badge variant="outline">{formatBytes(course.storage_bytes)}</Badge>
        </div>
      </CardContent>
    </Card>
  );
}
