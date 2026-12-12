"use client";

import {
  BookOpen,
  CalendarDays,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CourseCard } from "@/components/courses/course-card";
import { CourseDialog } from "@/components/courses/course-dialog";
import { SemesterDialog } from "@/components/courses/semester-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import type { Course, CourseList, Semester } from "@/types/course";

type ConfirmTarget =
  | { type: "semester"; item: Semester }
  | { type: "course"; item: Course }
  | null;

export default function CoursesPage() {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [semesterDialogOpen, setSemesterDialogOpen] = useState(false);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);

  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [defaultSemesterId, setDefaultSemesterId] = useState<number | undefined>();

  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);
  const [keepFilesTarget, setKeepFilesTarget] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setError(null);

    try {
      const [semesterData, courseData] = await Promise.all([
        apiFetch<Semester[]>("/api/semesters"),
        apiFetch<CourseList>("/api/courses?page_size=100"),
      ]);
      setSemesters(semesterData);
      setCourses(courseData.items);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat memuat data mata kuliah.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat ulang setiap kali halaman dibuka
    void load();
  }, [load]);

  const coursesBySemester = useMemo(() => {
    const map = new Map<number, Course[]>();
    for (const course of courses) {
      const list = map.get(course.semester_id) ?? [];
      list.push(course);
      map.set(course.semester_id, list);
    }
    return map;
  }, [courses]);

  function openCreateSemester() {
    setEditingSemester(null);
    setSemesterDialogOpen(true);
  }

  function openEditSemester(semester: Semester) {
    setEditingSemester(semester);
    setSemesterDialogOpen(true);
  }

  function openCreateCourse(semesterId?: number) {
    setEditingCourse(null);
    setDefaultSemesterId(semesterId);
    setCourseDialogOpen(true);
  }

  function openEditCourse(course: Course) {
    setEditingCourse(course);
    setDefaultSemesterId(course.semester_id);
    setCourseDialogOpen(true);
  }

  async function handleConfirmDelete() {
    const target = confirmTarget;
    if (!target) {
      return;
    }

    setDeleting(true);
    try {
      const path =
        target.type === "semester"
          ? `/api/semesters/${target.item.id}`
          : `/api/courses/${target.item.id}`;
      await apiFetch<void>(path, { method: "DELETE" });
      toast.success(
        target.type === "semester"
          ? "Semester dihapus."
          : "Mata kuliah dihapus.",
      );
      setConfirmTarget(null);
      await load();
    } catch (caught) {
      if (
        target.type === "course" &&
        caught instanceof ApiError &&
        caught.code === "course_not_empty"
      ) {
        setConfirmTarget(null);
        setKeepFilesTarget(target.item);
        toast.warning(
          "Mata kuliah masih memiliki berkas. Tinjau pilihan penghapusan.",
        );
      } else {
        toast.error(
          caught instanceof ApiError
            ? caught.message
            : "Tidak dapat menghapus data.",
        );
      }
    } finally {
      setDeleting(false);
    }
  }

  async function handleKeepFilesDelete() {
    const target = keepFilesTarget;
    if (!target) {
      return;
    }

    setDeleting(true);
    try {
      await apiFetch<void>(`/api/courses/${target.id}?keep_files=true`, {
        method: "DELETE",
      });
      toast.success(
        "Mata kuliah dihapus. Berkas dipindahkan ke Tanpa mata kuliah.",
      );
      setKeepFilesTarget(null);
      await load();
    } catch (caught) {
      toast.error(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat menghapus mata kuliah.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mata Kuliah"
        description="Kelola semester dan mata kuliah tempat berkas akademik dikelompokkan."
        actions={
          <Button onClick={openCreateSemester}>
            <Plus className="size-4" aria-hidden />
            Semester baru
          </Button>
        }
      />

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {!loading && error && (
        <div className="liquid-glass-panel rounded-xl border-red-200 p-4 text-sm text-red-700">
          <p>{error}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void load()}>
            Coba lagi
          </Button>
        </div>
      )}

      {!loading && !error && semesters.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          mascot="empty-courses"
          title="Belum ada semester"
          description="Buat semester terlebih dahulu untuk mulai mengelompokkan mata kuliah dan berkas."
          action={<Button onClick={openCreateSemester}>Buat semester</Button>}
        />
      )}

      {!loading && !error && semesters.length > 0 && (
        <div className="space-y-8">
          {semesters.map((semester) => {
            const semesterCourses = coursesBySemester.get(semester.id) ?? [];

            return (
              <section key={semester.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-fg">
                      {semester.name}
                    </h2>
                    <Badge variant="outline" className="!bg-coral-50 !border-coral-200 !hover:bg-coral-100">
                      {semester.academic_year} · {semester.term}
                    </Badge>
                    {semester.is_active && <Badge variant="success">Aktif</Badge>}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openCreateCourse(semester.id)}
                    >
                      <Plus className="size-4" aria-hidden />
                      Mata kuliah
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Aksi semester ${semester.name}`}
                        >
                          <MoreHorizontal className="size-4" aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openEditSemester(semester)}>
                          <Pencil className="size-4" aria-hidden />
                          Ubah semester
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          disabled={semester.course_count > 0}
                          onSelect={() =>
                            setConfirmTarget({ type: "semester", item: semester })
                          }
                        >
                          <Trash2 className="size-4" aria-hidden />
                          Hapus semester
                        </DropdownMenuItem>
                        {semester.course_count > 0 && (
                          <p className="px-2.5 py-1.5 text-xs text-fg-subtle">
                            Hapus mata kuliah terlebih dahulu.
                          </p>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {semesterCourses.length === 0 ? (
                  <div className="liquid-glass-inset rounded-xl border border-dashed border-border-strong px-4 py-8 text-center">
                    <BookOpen className="mx-auto size-6 text-fg-subtle" aria-hidden />
                    <p className="mt-2 text-sm font-medium text-fg-secondary">
                      Belum ada mata kuliah
                    </p>
                    <p className="mt-1 text-xs text-fg-muted">
                      Tambahkan mata kuliah untuk semester ini.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-3"
                      onClick={() => openCreateCourse(semester.id)}
                    >
                      <Plus className="size-4" aria-hidden />
                      Tambah mata kuliah
                    </Button>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {semesterCourses.map((course) => (
                      <CourseCard
                        key={course.id}
                        course={course}
                        onEdit={openEditCourse}
                        onDelete={(item) =>
                          setConfirmTarget({ type: "course", item })
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {semesterDialogOpen && (
        <SemesterDialog
          open={semesterDialogOpen}
          onOpenChange={setSemesterDialogOpen}
          semester={editingSemester}
          onSaved={() => void load()}
        />
      )}

      {courseDialogOpen && (
        <CourseDialog
          open={courseDialogOpen}
          onOpenChange={setCourseDialogOpen}
          semesters={semesters}
          defaultSemesterId={defaultSemesterId}
          course={editingCourse}
          onSaved={() => void load()}
        />
      )}

      <ConfirmDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmTarget(null);
          }
        }}
        title={
          confirmTarget?.type === "semester"
            ? "Hapus semester?"
            : "Hapus mata kuliah?"
        }
        description={
          confirmTarget?.type === "semester"
            ? `Semester "${confirmTarget.item.name}" akan dihapus. Tindakan ini tidak dapat dibatalkan.`
            : confirmTarget?.type === "course"
              ? `Mata kuliah "${confirmTarget.item.course_name}" akan dihapus. Tindakan ini tidak dapat dibatalkan.`
              : ""
        }
        confirmLabel={deleting ? "Menghapus..." : "Hapus"}
        destructive
        onConfirm={() => void handleConfirmDelete()}
      />

      <ConfirmDialog
        open={keepFilesTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setKeepFilesTarget(null);
          }
        }}
        title="Hapus mata kuliah dan pertahankan berkas?"
        description={
          keepFilesTarget
            ? `Mata kuliah "${keepFilesTarget.course_name}" masih memiliki ${keepFilesTarget.file_count} berkas. Berkas akan dipindahkan ke "Tanpa mata kuliah" agar tidak ikut terhapus.`
            : ""
        }
        confirmLabel={deleting ? "Menghapus..." : "Hapus dan pertahankan berkas"}
        destructive
        onConfirm={() => void handleKeepFilesDelete()}
      />
    </div>
  );
}
