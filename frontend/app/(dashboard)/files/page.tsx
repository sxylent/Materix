"use client";

import { FolderOpen, SearchX, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { FileTable } from "@/components/files/file-table";
import { SearchInput } from "@/components/search/search-input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar, FilterField } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch, filesApi } from "@/lib/api";
import { FILE_TYPE_OPTIONS } from "@/lib/files";
import type { DataTableSort } from "@/components/ui/data-table";
import type { Course, CourseList } from "@/types/course";
import type { FileItem } from "@/types/file";

const PAGE_SIZE = 20;

export default function FilesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sort, setSort] = useState<DataTableSort>({
    key: "date",
    direction: "desc",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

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
          setCourses([]);
          toast.error("Tidak dapat memuat daftar mata kuliah.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    const courseId = courseFilter === "unorganized" ? undefined : (courseFilter !== "all" ? Number(courseFilter) : undefined);
    const unorganized = courseFilter === "unorganized";
    const type = typeFilter !== "all" ? typeFilter : undefined;

    filesApi.list({
      course_id: courseId,
      unorganized,
      type,
      q: debouncedQuery,
      page,
      page_size: PAGE_SIZE,
      sort: sort.key,
      order: sort.direction,
    })
      .then((data) => {
        if (!cancelled) {
          setFiles(data.items);
          setTotal(data.total);
          setError(null);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Tidak dapat memuat daftar berkas.",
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
  }, [courseFilter, typeFilter, debouncedQuery, page, sort.key, sort.direction, version]);

  function reload() {
    setLoading(true);
    setVersion((current) => current + 1);
  }

  function resetFilters() {
    setLoading(true);
    setQuery("");
    setDebouncedQuery("");
    setCourseFilter("all");
    setTypeFilter("all");
    setPage(1);
  }

  function handleSortChange(key: string) {
    setLoading(true);
    setPage(1);
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : {
            key,
            direction: key === "date" || key === "size" ? "desc" : "asc",
          },
    );
  }

  const hasFilters =
    courseFilter !== "all" || typeFilter !== "all" || debouncedQuery.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Semua Berkas"
        description="Telusuri seluruh berkas akademik, filter berdasarkan mata kuliah atau jenis, lalu kelola metadatanya."
        actions={
          <>
            <Button asChild>
              <Link href="/uploads">
                <UploadCloud className="size-4" aria-hidden />
                Unggah berkas
              </Link>
            </Button>
          </>
        }
      />

      <FilterBar className="liquid-glass-inset rounded-xl p-4">
        <FilterField label="Nama berkas" htmlFor="files-name-filter">
          <SearchInput
            id="files-name-filter"
            value={query}
            onChange={setQuery}
            placeholder="Cari nama berkas..."
            className="sm:max-w-xs"
            inputClassName="liquid-glass-control"
          />
        </FilterField>
        <FilterField label="Mata kuliah" htmlFor="files-course-filter">
          <Select
            value={courseFilter}
            onValueChange={(value) => {
              setLoading(true);
              setPage(1);
              setCourseFilter(value);
            }}
          >
            <SelectTrigger id="files-course-filter" className="liquid-glass-control sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua mata kuliah</SelectItem>
              <SelectItem value="unorganized">Tanpa mata kuliah</SelectItem>
              {courses.map((course) => (
                <SelectItem key={course.id} value={String(course.id)}>
                  {course.course_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        <FilterField label="Jenis berkas" htmlFor="files-type-filter">
          <Select
            value={typeFilter}
            onValueChange={(value) => {
              setLoading(true);
              setPage(1);
              setTypeFilter(value);
            }}
          >
            <SelectTrigger id="files-type-filter" className="liquid-glass-control sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua jenis</SelectItem>
              {FILE_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
      </FilterBar>

      {error && (
        <div className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract rounded-xl p-4 text-sm text-red-700">
          <p>{error}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>
            Coba lagi
          </Button>
        </div>
      )}

      {loading && !error && (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {!loading && !error && (
        <div className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract overflow-hidden rounded-2xl">
          <FileTable
            files={files}
            onChanged={reload}
            showCourse
            enableBulkSelection
            sort={sort}
            onSortChange={handleSortChange}
            emptyState={
              hasFilters ? (
                <EmptyState
                  icon={SearchX}
                  mascot="search-empty"
                  title="Tidak ada berkas yang cocok"
                  description="Coba ubah kata kunci atau filter yang digunakan."
                  action={
                    <Button variant="secondary" onClick={resetFilters}>
                      Reset filter
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={FolderOpen}
                  mascot="empty-files"
                  title="Belum ada berkas"
                  description="Berkas yang diunggah ke Materix akan muncul di sini. Anda bisa mulai dari Upload Center."
                  action={
                    <Button asChild variant="secondary">
                      <Link href="/uploads">
                        <UploadCloud className="size-4" aria-hidden />
                        Buka Upload Center
                      </Link>
                    </Button>
                  }
                />
              )
            }
          />
          {total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={(nextPage) => {
                setLoading(true);
                setPage(nextPage);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
