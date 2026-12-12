"use client";

import { ArrowLeft, BookOpen } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { CourseFiles } from "@/components/courses/course-files";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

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
  }, [courseId, version]);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-fg-muted">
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
          <div
            className="liquid-glass-hero flex items-start gap-3 rounded-xl p-5"
            style={{ backgroundColor: `${course.color}14` }}
          >
            <span
              className="mt-1 size-4 shrink-0 rounded-full"
              style={{ backgroundColor: course.color }}
              aria-hidden
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">
                  {course.course_name}
                </h1>
              </div>
              <p className="text-sm text-fg-muted">
                {course.semester_name} · Dibuat {formatDateTime(course.created_at)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="liquid-glass-panel">
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                  Berkas
                </p>
                <p className="mt-1 text-2xl font-semibold text-fg">
                  {course.file_count}
                </p>
              </CardContent>
            </Card>
            <Card className="liquid-glass-panel">
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                  Penyimpanan
                </p>
                <p className="mt-1 text-2xl font-semibold text-fg">
                  {formatBytes(course.storage_bytes)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="files">
            <TabsList
              aria-label="Bagian mata kuliah"
              className="liquid-glass-inset"
            >
              <TabsTrigger value="files">Berkas</TabsTrigger>
              <TabsTrigger value="about">Tentang</TabsTrigger>
            </TabsList>

            <TabsContent value="files">
              <CourseFiles
                courseId={course.id}
                onChanged={() => setVersion((current) => current + 1)}
              />
            </TabsContent>

            <TabsContent value="about">
              <Card className="liquid-glass-panel">
                <CardHeader>
                  <span className="liquid-glass-inset flex size-9 items-center justify-center rounded-lg text-brand">
                    <BookOpen className="size-4.5" aria-hidden />
                  </span>
                  <CardTitle className="pt-2">Deskripsi</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-fg-secondary">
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
