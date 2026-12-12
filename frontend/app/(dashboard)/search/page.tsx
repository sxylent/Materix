"use client";

import { Search, SearchX } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { FilePreviewDialog } from "@/components/files/file-preview-dialog";
import { SearchInput } from "@/components/search/search-input";
import { SearchResultCard } from "@/components/search/search-result-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar, FilterField } from "@/components/ui/filter-bar";
import { Input } from "@/components/ui/input";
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
import { ApiError, apiFetch } from "@/lib/api";
import { FILE_TYPE_OPTIONS } from "@/lib/files";
import { useDebounce } from "@/hooks/use-debounce";
import type { Course, CourseList } from "@/types/course";
import type { SearchResponse } from "@/types/search";

const SORT_OPTIONS = [
  { value: "relevance_desc", label: "Paling relevan" },
  { value: "date_desc", label: "Terbaru" },
  { value: "date_asc", label: "Terlama" },
  { value: "name_asc", label: "Nama A–Z" },
  { value: "name_desc", label: "Nama Z–A" },
  { value: "size_desc", label: "Ukuran terbesar" },
] as const;

const PAGE_SIZE = 20;

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  const [courseId, setCourseId] = useState("all");
  const [fileType, setFileType] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortValue, setSortValue] = useState<string>("relevance_desc");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [courses, setCourses] = useState<Course[]>([]);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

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
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      return;
    }

    const [sort, order] = sortValue.split("_");
    const params = new URLSearchParams({
      q: trimmed,
      sort,
      order,
      page: String(page),
      page_size: String(PAGE_SIZE),
    });
    if (courseId !== "all") {
      params.set("course_id", courseId);
    }
    if (fileType !== "all") {
      params.set("type", fileType);
    }
    if (dateFrom) {
      params.set("date_from", dateFrom);
    }
    if (dateTo) {
      params.set("date_to", dateTo);
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<SearchResponse>(
          `/api/search?${params.toString()}`,
        );
        if (!cancelled) {
          setResult(data);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Tidak dapat menjalankan pencarian.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [
    debouncedQuery,
    courseId,
    fileType,
    dateFrom,
    dateTo,
    sortValue,
    page,
    reloadKey,
  ]);

  function updateQuery(value: string) {
    setQuery(value);
    setPage(1);
    setPreviewIndex(null);
  }

  function resetFilters() {
    setCourseId("all");
    setFileType("all");
    setDateFrom("");
    setDateTo("");
    setSortValue("relevance_desc");
    setPage(1);
  }

  const items = result?.items ?? [];
  const previewItem =
    previewIndex !== null ? (items[previewIndex] ?? null) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pencarian"
        description="Cari isi dokumen, nama berkas, mata kuliah, jenis dokumen, dan topik di seluruh ruang belajar Anda."
      />

      <Card className="liquid-glass-panel">
        <CardContent className="space-y-4 p-5">
          <SearchInput
            value={query}
            onChange={updateQuery}
            placeholder="Contoh: integral parsial"
            ariaLabel="Cari dokumen"
            autoFocus
          />

          <FilterBar className="flex-wrap items-end">
            <FilterField label="Mata kuliah" className="w-full sm:w-52">
              <Select
                value={courseId}
                onValueChange={(value) => {
                  setCourseId(value);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter mata kuliah" className="liquid-glass-control">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua mata kuliah</SelectItem>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={String(course.id)}>
                      {course.course_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Jenis berkas" className="w-full sm:w-40">
              <Select
                value={fileType}
                onValueChange={(value) => {
                  setFileType(value);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter jenis berkas" className="liquid-glass-control">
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

            <FilterField label="Dari tanggal" className="w-full sm:w-40">
              <Input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
                className="liquid-glass-control"
              />
            </FilterField>

            <FilterField label="Sampai tanggal" className="w-full sm:w-40">
              <Input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
                className="liquid-glass-control"
              />
            </FilterField>

            <FilterField label="Urutkan" className="w-full sm:w-48">
              <Select
                value={sortValue}
                onValueChange={(value) => {
                  setSortValue(value);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Urutkan hasil" className="liquid-glass-control">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset filter
            </Button>
          </FilterBar>
        </CardContent>
      </Card>

      {error && debouncedQuery.trim() !== "" && (
        <div className="liquid-glass-panel rounded-xl border-red-200 p-4 text-sm text-red-700">
          <p>{error}</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={() => setReloadKey((current) => current + 1)}
          >
            Coba lagi
          </Button>
        </div>
      )}

      {loading && !error && debouncedQuery.trim() !== "" && (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {!loading && !error && debouncedQuery.trim() === "" && (
        <EmptyState
          icon={Search}
          mascot="search-empty"
          title="Mulai mencari di seluruh arsip"
          description="Ketik kata kunci untuk mencari nama berkas, nama mata kuliah, topik, jenis dokumen, dan isi teks yang sudah diekstrak. Pencarian isi berjalan lokal dengan SQLite FTS5."
        />
      )}

      {!loading && !error && debouncedQuery.trim() !== "" && result && (
        <div className="space-y-4">
          <p className="text-sm text-fg-muted">
            <span className="font-semibold text-fg">{result.total}</span>{" "}
            hasil untuk{" "}
            <span className="font-medium text-fg">
              “{result.query.trim()}”
            </span>
            {result.engine === "like" && (
              <span className="ml-1 text-xs text-fg-subtle">
                (mode pencarian cadangan)
              </span>
            )}
          </p>

          {items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              mascot="search-empty"
              title="Tidak ada dokumen yang cocok"
              description="Coba kata kunci lain, longgarkan filter, atau pastikan dokumen sudah selesai diekstrak agar isinya dapat dicari."
            />
          ) : (
            <div className="space-y-3">
              {items.map((item, index) => (
                <SearchResultCard
                  key={item.id}
                  item={item}
                  onPreview={() => setPreviewIndex(index)}
                />
              ))}
            </div>
          )}

          {result.total > PAGE_SIZE && (
            <div className="liquid-glass-panel rounded-xl">
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={result.total}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      <FilePreviewDialog
        file={previewItem}
        open={previewItem !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewIndex(null);
          }
        }}
        onPrevious={
          previewIndex !== null && previewIndex > 0
            ? () => setPreviewIndex((current) => Math.max(0, (current ?? 0) - 1))
            : undefined
        }
        onNext={
          previewIndex !== null && previewIndex < items.length - 1
            ? () =>
                setPreviewIndex((current) =>
                  Math.min(items.length - 1, (current ?? 0) + 1),
                )
            : undefined
        }
        positionLabel={
          previewIndex !== null
            ? `${previewIndex + 1} dari ${items.length}`
            : undefined
        }
      />
    </div>
  );
}
