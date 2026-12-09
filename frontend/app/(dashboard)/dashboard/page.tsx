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

import { FileIcon } from "@/components/files/file-icon";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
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
    href: "/smart-organizer",
    action: "Buka smart organizer",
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
      <PageHeader
        title="Dashboard"
        description={
          firstName
            ? `Selamat datang, ${firstName}. Berikut ringkasan ruang belajar Anda.`
            : "Ringkasan ruang belajar akademik Anda."
        }
        actions={
          <Button asChild>
            <Link href="/uploads">
              <UploadCloud className="size-4" aria-hidden />
              Unggah berkas
            </Link>
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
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
      ) : isEmpty ? (
        <Card>
          <CardHeader>
            <CardTitle>Mulai menyiapkan ruang belajar</CardTitle>
            <p className="text-sm text-zinc-500">
              Tiga langkah awal untuk merapikan berkas akademik.
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.title}
                  className="rounded-lg border border-zinc-200 p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="text-xs font-semibold text-zinc-400">
                      Langkah {index + 1}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-zinc-900">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-500">
                    {step.description}
                  </p>
                  <Link
                    href={step.href}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    {step.action}
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : (
        data && stats && (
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
                label="Rekomendasi menunggu"
                value={stats.pending_classifications}
                icon={Sparkles}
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
                className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden
                  />
                  <span>
                    {stats.overdue_assignments} tugas melewati tenggat dan belum
                    selesai.
                  </span>
                </div>
                <Button asChild variant="secondary" size="sm">
                  <Link href="/assignments">Lihat tugas</Link>
                </Button>
              </div>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2">
                  <CardTitle>Berkas terbaru</CardTitle>
                  <Link
                    href="/files"
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Lihat semua
                  </Link>
                </CardHeader>
                <CardContent>
                  {data.recent_files.length === 0 ? (
                    <EmptyState
                      icon={Files}
                      title="Belum ada berkas"
                      description="Unggah dokumen pertama Anda untuk mulai mengorganisasi materi kuliah."
                      className="border-0 bg-transparent py-8"
                      action={
                        <Button asChild variant="secondary" size="sm">
                          <Link href="/uploads">Unggah berkas</Link>
                        </Button>
                      }
                    />
                  ) : (
                    <ul className="divide-y divide-zinc-100">
                      {data.recent_files.map((file) => (
                        <li
                          key={file.id}
                          className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <FileIcon extension={file.extension} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-zinc-900">
                              {file.display_filename}
                            </p>
                            <p className="truncate text-xs text-zinc-500">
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

              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2">
                  <CardTitle>Tenggat terdekat</CardTitle>
                  <Link
                    href="/assignments"
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Lihat tugas
                  </Link>
                </CardHeader>
                <CardContent>
                  {data.upcoming_assignments.length === 0 ? (
                    <EmptyState
                      icon={CalendarClock}
                      title="Belum ada tenggat mendatang"
                      description="Tugas dengan tenggat terdekat akan muncul di panel ini."
                      className="border-0 bg-transparent py-8"
                      action={
                        <Button asChild variant="secondary" size="sm">
                          <Link href="/assignments">
                            <Plus className="size-4" aria-hidden />
                            Tambah tugas
                          </Link>
                        </Button>
                      }
                    />
                  ) : (
                    <ul className="divide-y divide-zinc-100">
                      {data.upcoming_assignments.map((assignment) => (
                        <li
                          key={assignment.id}
                          className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="truncate text-sm font-medium text-zinc-900">
                              {assignment.title}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {assignment.course_code ?? "Tanpa kode"} ·{" "}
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

            <Card>
              <CardHeader className="flex-row items-center justify-between gap-2">
                <CardTitle>Mata kuliah</CardTitle>
                <Link
                  href="/courses"
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Kelola mata kuliah
                </Link>
              </CardHeader>
              <CardContent>
                {data.courses.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title="Belum ada mata kuliah"
                    description="Buat semester dan mata kuliah agar berkas dapat dikelompokkan."
                    className="border-0 bg-transparent py-8"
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
                        className="flex items-start gap-3 rounded-lg border border-zinc-200 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
                      >
                        <span
                          className="mt-1 size-3 shrink-0 rounded-full"
                          style={{ backgroundColor: course.color }}
                          aria-hidden
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-zinc-900">
                            {course.course_name}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {course.course_code} · {course.file_count} berkas ·{" "}
                            {formatBytes(course.storage_bytes)}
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
    </div>
  );
}
