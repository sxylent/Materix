"use client";

import {
  Check,
  Download,
  FileSearch,
  FolderInput,
  MoreHorizontal,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState, type AnimationEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { ExtractionBadge } from "@/components/files/extraction-badge";
import { FilePreviewDialog } from "@/components/files/file-preview-dialog";
import { FileDetailDialog } from "@/components/files/file-detail-dialog";
import { FileIcon } from "@/components/files/file-icon";
import { downloadFile } from "@/lib/files";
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
import { ApiError, apiFetch, filesApi } from "@/lib/api";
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
  enableBulkSelection?: boolean;
}

export function FileTable({
  files,
  onChanged,
  showCourse = false,
  sort,
  onSortChange,
  emptyState,
  enableBulkSelection = false,
}: FileTableProps) {
  const [renameTarget, setRenameTarget] = useState<FileItem | null>(null);
  const [moveTarget, setMoveTarget] = useState<FileItem | null>(null);
  const [detailTarget, setDetailTarget] = useState<FileItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<FileItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null);
  const [classifyingId, setClassifyingId] = useState<number | null>(null);
  const [bulkSelected, setBulkSelected] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkSelectionMode, setBulkSelectionMode] = useState(false);
  const [bulkExitPending, setBulkExitPending] = useState(false);
  const [refreshAfterBulkExit, setRefreshAfterBulkExit] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  function finishBulkSelectionExit(event: AnimationEvent<HTMLDivElement>) {
    if (
      event.target !== event.currentTarget ||
      event.animationName !== "bulk-toolbar-exit"
    ) {
      return;
    }

    setBulkSelectionMode(false);
    setBulkExitPending(false);
    setBulkSelected(new Set());

    if (refreshAfterBulkExit) {
      setRefreshAfterBulkExit(false);
      onChanged();
    }
  }

  function closeBulkSelectionMode(refresh = false) {
    setRefreshAfterBulkExit(refresh);
    setBulkExitPending(true);
  }

  async function handleClassify(file: FileItem) {
    setClassifyingId(file.id);
    try {
      await apiFetch(`/api/files/${file.id}/classify`, { method: "POST" });
      toast.success("Rekomendasi klasifikasi dibuat.");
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

  async function handleBulkDelete() {
    const selectedIds = Array.from(bulkSelected);
    if (selectedIds.length === 0) {
      return;
    }

    setBulkDeleting(true);
    try {
      const result = await filesApi.bulkDelete(selectedIds);
      toast.success(`${result.deleted_count} berkas dihapus dari daftar.`);
      setBulkDeleteOpen(false);
      closeBulkSelectionMode(true);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat menghapus berkas.",
      );
    } finally {
      setBulkDeleting(false);
    }
  }

  const columns: DataTableColumn<FileItem>[] = [
    ...(enableBulkSelection && bulkSelectionMode
      ? [{
          key: "select",
          header: <span className="bulk-select-label-shift">Pilih</span>,
          className: "w-16 text-center",
          sortable: false,
          render: (file: FileItem) => {
            const isSelected = bulkSelected.has(file.id);
            return (
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  aria-label={`${isSelected ? "Batalkan pilihan" : "Pilih"} ${file.display_filename}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setBulkSelected((current) => {
                      const next = new Set(current);
                      if (next.has(file.id)) next.delete(file.id);
                      else next.add(file.id);
                      return next;
                    });
                  }}
                  className={cn(
                    "grid size-5 place-items-center rounded-md border transition-[background-color,border-color,box-shadow,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-95",
                    isSelected
                      ? "border-coral-500 bg-coral-500 text-white shadow-sm shadow-coral-500/25"
                      : "border-coral-200 bg-white/80 text-transparent hover:border-coral-400 hover:bg-coral-50",
                  )}
                >
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </button>
              </div>
            );
          },
        } as DataTableColumn<FileItem>]
      : []),
    {
      key: "name",
      header: "Nama berkas",
      sortable: true,
      render: (file) => {
        const previewable = ["pdf", "png", "jpg", "jpeg", "gif", "webp"].includes(file.extension.toLowerCase());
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
                    ? "text-fg hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    : "text-fg-muted cursor-default",
                )}
                aria-label={
                  previewable
                    ? `Pratinjau ${file.display_filename}`
                    : `Pratinjau tidak tersedia untuk ${file.extension.toUpperCase()}`
                }
              >
                {file.display_filename}
              </button>
              <p className="truncate text-xs text-fg-muted">
                {showCourse
                  ? `${file.course_name ?? "Tanpa mata kuliah"}${
                      file.folder_name ? ` · ${file.folder_name}` : ""
                    }`
                  : (file.folder_name ?? "Tanpa folder")}
              </p>
              {file.original_filename !== file.display_filename && (
                <p className="truncate text-xs text-fg-subtle">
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
              Detail &amp; ekstraksi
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
            <DropdownMenuItem
              onSelect={() => {
                if (enableBulkSelection) {
                  setBulkSelected((current) => new Set([...current, file.id]));
                  setBulkExitPending(false);
                  setRefreshAfterBulkExit(false);
                  setBulkSelectionMode(true);
                } else {
                  setDeleteTarget(file);
                }
              }}
            >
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
      <div
        className={cn(
          bulkSelectionMode &&
            (bulkExitPending
              ? "bulk-select-exit pointer-events-none"
              : "bulk-select-enter"),
        )}
      >
        <DataTable
          columns={columns}
          rows={files}
          getRowKey={(file) => file.id}
          sort={sort}
          onSortChange={onSortChange}
          emptyState={emptyState}
          caption="Daftar berkas akademik"
        />
      </div>

      {enableBulkSelection && bulkSelectionMode && (
        <div
          onAnimationEnd={finishBulkSelectionExit}
          className={cn(
            "liquid-glass-inset mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-coral-200/70 bg-coral-50/65 px-4 py-3",
            bulkExitPending ? "bulk-delete-toolbar-exit" : "bulk-delete-toolbar-enter",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-coral-200 bg-white/75 text-coral-600 shadow-sm">
              <Trash2 className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-fg">Pilih berkas yang akan dihapus</p>
              <p className="text-xs text-fg-secondary">
                {bulkSelected.size} berkas dipilih. Centang beberapa berkas jika diperlukan.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                closeBulkSelectionMode();
              }}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={bulkSelected.size === 0 || bulkDeleting}
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden />
              Hapus {bulkSelected.size} berkas
            </Button>
          </div>
        </div>
      )}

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
      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Hapus ${bulkSelected.size} berkas?`}
        description="Berkas terpilih akan dihapus dari daftar dan dipindahkan ke folder sampah lokal. Tindakan ini tidak dapat dibatalkan dari aplikasi."
        confirmLabel={bulkDeleting ? "Menghapus..." : `Hapus ${bulkSelected.size} berkas`}
        destructive
        contentClassName="animate-bulk-confirm-wipe"
        onConfirm={() => void handleBulkDelete()}
      />
    </>
  );
}
