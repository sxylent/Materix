"use client";

import { ArrowLeft, BookOpen, FolderOpen } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError, apiFetch } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { Course } from "@/types/course";

export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params.courseId;
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset status saat parameter rute berubah
    setLoading(true);

    apiFetch<Course>(`/api/courses/${courseId}`)
      .then((data) => {
        if (!cancelled) {
          setCourse(data);
          setError(null);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Tidak dapat memuat mata kuliah.",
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
  }, [courseId]);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-zinc-500">
        <Link href="/courses">
          <ArrowLeft className="size-4" aria-hidden />
          Kembali ke mata kuliah
        </Link>
      </Button>

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && course && (
        <>
          <div className="flex items-start gap-3">
            <span
              className="mt-1 size-4 shrink-0 rounded-full"
              style={{ backgroundColor: course.color }}
              aria-hidden
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
                  {course.course_name}
                </h1>
                <Badge variant="outline">{course.course_code}</Badge>
              </div>
              <p className="text-sm text-zinc-500">
                {course.semester_name} · Dibuat {formatDateTime(course.created_at)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Berkas
                </p>
                <p className="mt-1 text-2xl font-semibold text-zinc-900">
                  {course.file_count}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Penyimpanan
                </p>
                <p className="mt-1 text-2xl font-semibold text-zinc-900">
                  {formatBytes(course.storage_bytes)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="files">
            <TabsList aria-label="Bagian mata kuliah">
              <TabsTrigger value="files">Berkas</TabsTrigger>
              <TabsTrigger value="about">Tentang</TabsTrigger>
            </TabsList>

            <TabsContent value="files">
              <EmptyState
                icon={FolderOpen}
                title="Belum ada berkas"
                description="Berkas yang diunggah ke mata kuliah ini akan tampil di sini setelah fitur upload tersedia."
                action={
                  <Button asChild variant="secondary">
                    <Link href="/uploads">Buka Upload Center</Link>
                  </Button>
                }
              />
            </TabsContent>

            <TabsContent value="about">
              <Card>
                <CardHeader>
                  <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <BookOpen className="size-4.5" aria-hidden />
                  </span>
                  <CardTitle className="pt-2">Deskripsi</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-zinc-600">
                    {course.description ?? "Mata kuliah ini belum memiliki deskripsi."}
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
