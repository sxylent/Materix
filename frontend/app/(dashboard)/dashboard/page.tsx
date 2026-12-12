"use client";

import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Files,
  HardDrive,
  Plus,
  RefreshCw,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { OrganizerQueue } from "@/components/dashboard/organizer-queue";
import { StatCard } from "@/components/dashboard/stat-card";
import { WelcomeHero } from "@/components/dashboard/welcome-hero";
import { FileIcon } from "@/components/files/file-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, apiFetch } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { DashboardData } from "@/types/dashboard";

const PRIORITY_LABELS: Record<string, string> = {
  low: "Rendah",
  medium: "Sedang",
  high: "Tinggi",
};

const PRIORITY_VARIANTS: Record<
  string,
  "secondary" | "warning" | "danger"
> = {
  low: "secondary",
  medium: "warning",
  high: "danger",
};

const steps = [
  {
    icon: BookOpen,
    title: "Siapkan mata kuliah",
    description:
      "Kelompokkan berkas berdasarkan semester dan mata kuliah agar mudah ditemukan kembali.",
    href: "/courses",
    action: "Buka mata kuliah",
  },
  {
    icon: UploadCloud,
    title: "Unggah berkas akademik",
    description:
      "Tambahkan PDF, dokumen, presentasi, spreadsheet, catatan, atau gambar dalam satu tempat.",
    href: "/uploads",
    action: "Buka upload center",
  },
  {
    icon: Sparkles,
    title: "Tinjau klasifikasi",
    description:
      "Periksa rekomendasi mata kuliah, topik, dan nama berkas sebelum diterapkan.",
    href: "/uploads",
    action: "Buka upload center",
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    apiFetch<DashboardData>("/api/dashboard")
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setError(null);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Tidak dapat memuat ringkasan dashboard.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [version]);

  const retry = useCallback(() => setVersion((current) => current + 1), []);

  const firstName = user?.name.split(" ")[0];
  const stats = data?.stats;
  const isEmpty =
    !loading && stats !== undefined && stats.total_files === 0 && stats.total_courses === 0;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract flex flex-col gap-3 rounded-xl border-red-200 bg-red-50/75 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="liquid-glass-inset flex items-start gap-2 rounded-lg px-3 py-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={retry}>
            <RefreshCw className="size-4" aria-hidden />
            Coba lagi
          </Button>
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-6">
          <Skeleton className="h-44 rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-xl" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      ) : (
        <>
          {stats && (
            <WelcomeHero
              firstName={firstName}
              totalFiles={stats.total_files}
              totalCourses={stats.total_courses}
              pendingClassifications={stats.pending_classifications}
            />
          )}

          {isEmpty ? (
            <Card className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract liquid-glass-refract">
              <CardHeader>
                <CardTitle className="font-display text-base">
                  Mulai menyiapkan ruang belajar
                </CardTitle>
                <p className="text-sm text-fg-muted">
                  Tiga langkah awal untuk merapikan berkas akademik.
                </p>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-3">
                {steps.map((step, index) => {
                  const Icon = step.icon;

                  return (
                    <div
                      key={step.title}
                      className="liquid-glass-inset liquid-glass-inset-hover rounded-xl p-4"
                    >
                      <div className="flex items-center gap-2">
                        <span className="liquid-glass-inset flex size-8 items-center justify-center rounded-lg text-brand">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="text-xs font-semibold text-fg-subtle">
                          Langkah {index + 1}
                        </span>
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-fg">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-fg-muted">
                        {step.description}
                      </p>
                      <Link
                        href={step.href}
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-brand-hover"
                      >
                        {step.action}
                      </Link>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ) : (
            data &&
            stats && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Total berkas"
                    value={stats.total_files}
                    icon={Files}
                    hint={`${stats.unorganized_files} tanpa mata kuliah`}
                  />
                  <StatCard
                    label="Mata kuliah"
                    value={stats.total_courses}
                    icon={BookOpen}
                    hint={
                      stats.active_semester_name
                        ? `Semester aktif: ${stats.active_semester_name}`
                        : `${stats.total_semesters} semester`
                    }
                  />
                  <StatCard
                    label="Penyimpanan terpakai"
                    value={formatBytes(stats.storage_bytes)}
                    icon={HardDrive}
                    hint={`${stats.total_folders} folder`}
                  />
                  <StatCard
                    label="Perlu Ditinjau"
                    value={stats.pending_classifications}
                    icon={Sparkles}
                    tone="focus"
                    hint={
                      stats.pending_classifications > 0
                        ? "Tinjau di Smart Organizer"
                        : "Tidak ada antrean tinjauan"
                    }
                  />
                </div>

                {stats.overdue_assignments > 0 && (
                  <div
                    role="status"
                    className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract flex flex-col gap-3 rounded-xl border-amber-200 bg-amber-50/75 p-4 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="liquid-glass-inset flex items-start gap-2 rounded-lg px-3 py-2">
                      <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden
                      />
                      <span>
                        {stats.overdue_assignments} tugas melewati tenggat dan
                        belum selesai.
                      </span>
                    </div>
                    <Button asChild variant="secondary" size="sm">
                      <Link href="/assignments">Lihat tugas</Link>
                    </Button>
                  </div>
                )}

                <OrganizerQueue pending={stats.pending_classifications} />

                <div className="grid gap-4 lg:grid-cols-2">
                  <Card className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract">
                    <CardHeader className="flex items-center justify-between gap-2 p-4 !space-y-0">
                      <CardTitle className="font-display">
                        Berkas terbaru
                      </CardTitle>
                      <Link
                        href="/files"
                        className="text-sm font-medium text-brand hover:text-brand-hover whitespace-nowrap"
                      >
                        Lihat semua
                      </Link>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 pt-0">
                      {data.recent_files.length === 0 ? (
                        <EmptyState
                          icon={Files}
                          mascot="empty-files"
                          title="Belum ada berkas"
                          description="Unggah dokumen pertama Anda untuk mulai mengorganisasi materi kuliah."
                          className="liquid-glass-inset rounded-xl py-8"
                          action={
                            <Button asChild variant="secondary" size="sm">
                              <Link href="/uploads">Unggah berkas</Link>
                            </Button>
                          }
                        />
                      ) : (
                        <ul className="space-y-2">
                          {data.recent_files.map((file) => (
                            <li
                              key={file.id}
                              className="liquid-glass-inset liquid-glass-inset-hover flex items-center gap-3 rounded-xl px-3 py-3"
                            >
                              <FileIcon extension={file.extension} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-fg">
                                  {file.display_filename}
                                </p>
                                <p className="truncate text-xs text-fg-muted">
                                  {file.course_name ?? "Tanpa mata kuliah"} ·{" "}
                                  {formatDateTime(file.uploaded_at)}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract flex flex-col">
                    <CardHeader className="flex items-center justify-between gap-2 p-4 !space-y-0">
                      <CardTitle className="font-display">
                        Tenggat terdekat
                      </CardTitle>
                      <Link
                        href="/assignments"
                        className="text-sm font-medium text-brand hover:text-brand-hover whitespace-nowrap"
                      >
                        Lihat tugas
                      </Link>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col px-4 pb-4 pt-0">
                      {data.upcoming_assignments.length === 0 ? (
                        <EmptyState
                          icon={CalendarClock}
                          mascot="empty-assignments"
                          title="Belum ada tenggat mendatang"
                          description="Tugas dengan tenggat terdekat akan muncul di panel ini."
                          className="liquid-glass-inset flex-1 rounded-xl py-8"
                          action={
                            <Button asChild variant="default" size="sm">
                              <Link href="/assignments">
                                <Plus className="size-4" aria-hidden />
                                Tambah tugas
                              </Link>
                            </Button>
                          }
                        />
                      ) : (
                        <ul className="flex flex-1 flex-col gap-2">
                          {data.upcoming_assignments.map((assignment) => (
                            <li
                              key={assignment.id}
                              className="liquid-glass-inset liquid-glass-inset-hover flex flex-1 items-center gap-3 rounded-xl px-3 py-3"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <p className="truncate text-sm font-medium text-fg">
                                  {assignment.title}
                                </p>
                                <p className="text-xs text-fg-muted">
                                  {assignment.course_name ?? "Tanpa mata kuliah"} ·{" "}
                                  {formatDateTime(assignment.due_date)}
                                </p>
                              </div>
                              <Badge
                                variant={
                                  PRIORITY_VARIANTS[assignment.priority] ??
                                  "secondary"
                                }
                              >
                                {PRIORITY_LABELS[assignment.priority] ??
                                  assignment.priority}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <Card className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract">
                  <CardHeader className="flex items-center justify-between gap-2 p-4 !space-y-0">
                    <CardTitle className="font-display">Mata kuliah</CardTitle>
                    <Link
                      href="/courses"
                      className="text-sm font-medium text-brand hover:text-brand-hover whitespace-nowrap"
                    >
                      Kelola mata kuliah
                    </Link>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 pt-0">
                    {data.courses.length === 0 ? (
                      <EmptyState
                        icon={BookOpen}
                        mascot="empty-courses"
                        title="Belum ada mata kuliah"
                        description="Buat semester dan mata kuliah agar berkas dapat dikelompokkan."
                        className="liquid-glass-inset rounded-xl py-8"
                        action={
                          <Button asChild variant="secondary" size="sm">
                            <Link href="/courses">Buat mata kuliah</Link>
                          </Button>
                        }
                      />
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {data.courses.map((course) => (
                          <Link
                            key={course.id}
                            href={`/courses/${course.id}`}
                            className="liquid-glass-inset liquid-glass-inset-hover flex items-start gap-3 rounded-xl p-4 transition-[border-color,background-color,box-shadow] hover:border-coral-200 hover:shadow-warm"
                          >
                            <span className="liquid-glass-inset flex size-8 shrink-0 items-center justify-center rounded-lg">
                              <span
                                className="size-3 rounded-full"
                                style={{ backgroundColor: course.color }}
                                aria-hidden
                              />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-fg">
                                {course.course_name}
                              </p>
                              <p className="text-xs text-fg-muted">
                                {course.file_count} berkas · {formatBytes(course.storage_bytes)}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )
          )}
        </>
      )}
    </div>
  );
}
