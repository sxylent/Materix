"use client";

import {
  Download,
  FileSearch,
  FolderInput,
  MoreHorizontal,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ExtractionBadge } from "@/components/files/extraction-badge";
import { FilePreviewDialog } from "@/components/files/file-preview-dialog";
import { FileDetailDialog } from "@/components/files/file-detail-dialog";
import { FileIcon } from "@/components/files/file-icon";
import {
  MoveFileDialog,
  RenameFileDialog,
} from "@/components/files/file-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiError, apiFetch } from "@/lib/api";
import { downloadFile, isPreviewable } from "@/lib/files";
import { formatBytes, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/types/file";

interface FileTableProps {
  files: FileItem[];
  onChanged: () => void;
  showCourse?: boolean;
  sort?: DataTableSort;
  onSortChange?: (key: string) => void;
  emptyState?: ReactNode;
}

export function FileTable({
  files,
  onChanged,
  showCourse = false,
  sort,
  onSortChange,
  emptyState,
}: FileTableProps) {
  const [renameTarget, setRenameTarget] = useState<FileItem | null>(null);
  const [moveTarget, setMoveTarget] = useState<FileItem | null>(null);
  const [detailTarget, setDetailTarget] = useState<FileItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<FileItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null);
  const [classifyingId, setClassifyingId] = useState<number | null>(null);
  const router = useRouter();

  async function handleClassify(file: FileItem) {
    setClassifyingId(file.id);
    try {
      await apiFetch(`/api/files/${file.id}/classify`, { method: "POST" });
      toast.success("Rekomendasi klasifikasi dibuat.");
      router.push("/smart-organizer");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat menjalankan klasifikasi.",
      );
    } finally {
      setClassifyingId(null);
    }
  }
  const [deleting, setDeleting] = useState(false);

  async function handleDownload(file: FileItem) {
    try {
      await downloadFile(file);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Tidak dapat mengunduh berkas.",
      );
    }
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    try {
      await apiFetch<void>(`/api/files/${deleteTarget.id}`, { method: "DELETE" });
      toast.success("Berkas dihapus dari daftar.");
      setDeleteTarget(null);
      onChanged();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Tidak dapat menghapus berkas.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<FileItem>[] = [
    {
      key: "name",
      header: "Nama berkas",
      sortable: true,
      render: (file) => {
        const previewable = isPreviewable(file.extension);
        return (
          <div className="flex min-w-0 items-center gap-3">
            <FileIcon extension={file.extension} />
            <div className="min-w-0 flex-1">
              <button
                type="button"
                disabled={!previewable}
                onClick={() => {
                  if (previewable) setPreviewTarget(file);
                }}
                className={cn(
                  "w-full text-left truncate font-medium transition-colors",
                  previewable
                    ? "text-zinc-900 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    : "text-zinc-500 cursor-default",
                )}
                aria-label={
                  previewable
                    ? `Pratinjau ${file.display_filename}`
                    : `Pratinjau tidak tersedia untuk ${file.extension.toUpperCase()}`
                }
              >
                {file.display_filename}
              </button>
              <p className="truncate text-xs text-zinc-500">
                {showCourse
                  ? `${file.course_name ?? "Tanpa mata kuliah"}${
                      file.folder_name ? ` · ${file.folder_name}` : ""
                    }`
                  : (file.folder_name ?? "Tanpa folder")}
              </p>
              {file.original_filename !== file.display_filename && (
                <p className="truncate text-xs text-zinc-400">
                  Asli: {file.original_filename}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "type",
      header: "Jenis",
      sortable: true,
      className: "hidden sm:table-cell",
      render: (file) => (
        <Badge variant="outline">{file.extension.toUpperCase()}</Badge>
      ),
    },
    {
      key: "extraction",
      header: "Ekstraksi",
      className: "hidden md:table-cell",
      render: (file) => (
        <ExtractionBadge
          status={file.extraction_status}
          pageCount={file.extraction_page_count}
        />
      ),
    },
    {
      key: "size",
      header: "Ukuran",
      sortable: true,
      className: "hidden md:table-cell whitespace-nowrap",
      render: (file) => formatBytes(file.file_size),
    },
    {
      key: "date",
      header: "Diunggah",
      sortable: true,
      className: "hidden lg:table-cell whitespace-nowrap",
      render: (file) => formatDateTime(file.uploaded_at),
    },
    {
      key: "actions",
      header: "",
      className: "w-12 text-right",
      render: (file) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Aksi untuk ${file.display_filename}`}
            >
              <MoreHorizontal className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setDetailTarget(file)}>
              <FileSearch className="size-4" aria-hidden />
              Detail & ekstraksi
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={classifyingId === file.id}
              onSelect={() => void handleClassify(file)}
            >
              <Sparkles className="size-4" aria-hidden />
              Klasifikasikan
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void handleDownload(file)}>
              <Download className="size-4" aria-hidden />
              Unduh
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setRenameTarget(file)}>
              <Pencil className="size-4" aria-hidden />
              Ubah nama
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setMoveTarget(file)}>
              <FolderInput className="size-4" aria-hidden />
              Pindahkan
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setDeleteTarget(file)}>
              <Trash2 className="size-4" aria-hidden />
              Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={files}
        getRowKey={(file) => file.id}
        sort={sort}
        onSortChange={onSortChange}
        emptyState={emptyState}
        caption="Daftar berkas akademik"
      />

      {renameTarget && (
        <RenameFileDialog
          file={renameTarget}
          open
          onOpenChange={(open) => {
            if (!open) {
              setRenameTarget(null);
            }
          }}
          onSaved={onChanged}
        />
      )}

      {moveTarget && (
        <MoveFileDialog
          file={moveTarget}
          open
          onOpenChange={(open) => {
            if (!open) {
              setMoveTarget(null);
            }
          }}
          onSaved={onChanged}
        />
      )}

      {detailTarget && (
        <FileDetailDialog
          file={detailTarget}
          open
          onOpenChange={(open) => {
            if (!open) {
              setDetailTarget(null);
            }
          }}
          onChanged={onChanged}
        />
      )}

      {previewTarget && (
        <FilePreviewDialog
          file={previewTarget}
          open
          onOpenChange={(open) => {
            if (!open) {
              setPreviewTarget(null);
            }
          }}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        title="Hapus berkas?"
        description={
          deleteTarget
            ? `"${deleteTarget.display_filename}" akan dihapus dari daftar dan dipindahkan ke folder sampah lokal. Tindakan ini tidak dapat dibatalkan dari aplikasi.`
            : ""
        }
        confirmLabel={deleting ? "Menghapus..." : "Hapus"}
        destructive
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
