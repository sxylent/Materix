"use client";

import { FolderOpen, FolderPlus, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { FileTable } from "@/components/files/file-table";
import { FolderDialog } from "@/components/files/folder-dialog";
import { FolderTree } from "@/components/files/folder-tree";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import type { DataTableSort } from "@/components/ui/data-table";
import type { FileItem, FileList, Folder } from "@/types/file";

const PAGE_SIZE = 20;

interface CourseFilesProps {
  courseId: number;
  onChanged?: () => void;
}

interface FolderDialogState {
  mode: "create" | "edit";
  folder?: Folder;
  parentId?: number | null;
}

export function CourseFiles({ courseId, onChanged }: CourseFilesProps) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [sort, setSort] = useState<DataTableSort>({
    key: "date",
    direction: "desc",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [folderDialog, setFolderDialog] = useState<FolderDialogState | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Folder | null>(null);
  const [recursiveTarget, setRecursiveTarget] = useState<Folder | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Folder[]>(`/api/folders?course_id=${courseId}`)
      .then((data) => {
        if (!cancelled) {
          setFolders(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("Tidak dapat memuat folder.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [courseId, version]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      course_id: String(courseId),
      sort: sort.key,
      order: sort.direction,
      page: String(page),
      page_size: String(PAGE_SIZE),
    });
    if (selectedFolderId !== null) {
      params.set("folder_id", String(selectedFolderId));
    }

    apiFetch<FileList>(`/api/files?${params.toString()}`)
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
              : "Tidak dapat memuat berkas.",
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
  }, [courseId, selectedFolderId, page, sort.key, sort.direction, version]);

  const selectedFolder = useMemo(
    () => folders.find((folder) => folder.id === selectedFolderId) ?? null,
    [folders, selectedFolderId],
  );

  function reload() {
    setLoading(true);
    setVersion((current) => current + 1);
    onChanged?.();
  }

  function selectFolder(folderId: number | null) {
    setLoading(true);
    setPage(1);
    setSelectedFolderId(folderId);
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

  function handlePageChange(nextPage: number) {
    setLoading(true);
    setPage(nextPage);
  }

  async function deleteFolder(target: Folder, recursive: boolean) {
    setDeleting(true);
    try {
      await apiFetch<void>(
        `/api/folders/${target.id}${recursive ? "?recursive=true" : ""}`,
        { method: "DELETE" },
      );
      toast.success("Folder dihapus.");
      if (selectedFolderId === target.id) {
        setSelectedFolderId(null);
        setPage(1);
      }
      setDeleteTarget(null);
      setRecursiveTarget(null);
      reload();
    } catch (caught) {
      if (
        !recursive &&
        caught instanceof ApiError &&
        caught.code === "folder_not_empty"
      ) {
        setDeleteTarget(null);
        setRecursiveTarget(target);
        toast.warning("Folder tidak kosong. Tinjau penghapusan menyeluruh.");
      } else {
        toast.error(
          caught instanceof ApiError
            ? caught.message
            : "Tidak dapat menghapus folder.",
        );
      }
    } finally {
      setDeleting(false);
    }
  }

  const uploadHref = `/uploads?course_id=${courseId}${
    selectedFolderId !== null ? `&folder_id=${selectedFolderId}` : ""
  }`;

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="h-fit rounded-xl border border-zinc-200 bg-white p-2">
        <div className="flex items-center justify-between px-2 pb-2 pt-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Folder
          </p>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Buat folder"
            className="size-7"
            onClick={() =>
              setFolderDialog({
                mode: "create",
                parentId: selectedFolderId,
              })
            }
          >
            <FolderPlus className="size-4" aria-hidden />
          </Button>
        </div>

        <FolderTree
          folders={folders}
          selectedId={selectedFolderId}
          onSelect={selectFolder}
          onCreateChild={(parentId) =>
            setFolderDialog({ mode: "create", parentId })
          }
          onRename={(folder) => setFolderDialog({ mode: "edit", folder })}
          onDelete={(folder) => setDeleteTarget(folder)}
        />
      </aside>

      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-zinc-900">
              {selectedFolder ? selectedFolder.folder_name : "Semua berkas"}
            </h3>
            <p className="text-xs text-zinc-500">
              {total} berkas pada tampilan ini
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setFolderDialog({
                  mode: "create",
                  parentId: selectedFolderId,
                })
              }
            >
              <FolderPlus className="size-4" aria-hidden />
              Folder baru
            </Button>
            <Button asChild size="sm">
              <Link href={uploadHref}>
                <UploadCloud className="size-4" aria-hidden />
                Unggah berkas
              </Link>
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={reload}
            >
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
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <FileTable
              files={files}
              onChanged={reload}
              sort={sort}
              onSortChange={handleSortChange}
              emptyState={
                <EmptyState
                  icon={FolderOpen}
                  title={
                    selectedFolder
                      ? "Folder ini masih kosong"
                      : "Belum ada berkas di mata kuliah ini"
                  }
                  description="Unggah berkas akademik untuk mulai mengisi ruang belajar Anda."
                  action={
                    <Button asChild variant="secondary">
                      <Link href={uploadHref}>
                        <UploadCloud className="size-4" aria-hidden />
                        Buka Upload Center
                      </Link>
                    </Button>
                  }
                />
              }
            />
            {total > 0 && (
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={handlePageChange}
              />
            )}
          </div>
        )}
      </div>

      {folderDialog && (
        <FolderDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setFolderDialog(null);
            }
          }}
          courseId={courseId}
          folders={folders}
          folder={folderDialog.folder}
          defaultParentId={folderDialog.parentId ?? null}
          onSaved={reload}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        title="Hapus folder?"
        description={
          deleteTarget
            ? `Folder "${deleteTarget.folder_name}" akan dihapus. Bila masih berisi subfolder atau berkas, Anda akan diminta konfirmasi tambahan.`
            : ""
        }
        confirmLabel={deleting ? "Menghapus..." : "Hapus"}
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            void deleteFolder(deleteTarget, false);
          }
        }}
      />

      <ConfirmDialog
        open={recursiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRecursiveTarget(null);
          }
        }}
        title="Hapus folder beserta isinya?"
        description={
          recursiveTarget
            ? `Folder "${recursiveTarget.folder_name}" masih berisi subfolder atau berkas. Semua subfolder akan dihapus dan berkas di dalamnya dipindahkan ke sampah lokal.`
            : ""
        }
        confirmLabel={deleting ? "Menghapus..." : "Hapus semuanya"}
        destructive
        onConfirm={() => {
          if (recursiveTarget) {
            void deleteFolder(recursiveTarget, true);
          }
        }}
      />
    </div>
  );
}
