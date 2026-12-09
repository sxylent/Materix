"use client";

import {
  Folder as FolderIcon,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Folder } from "@/types/file";

interface FolderTreeProps {
  folders: Folder[];
  selectedId: number | null;
  onSelect: (folderId: number | null) => void;
  onCreateChild: (parentId: number) => void;
  onRename: (folder: Folder) => void;
  onDelete: (folder: Folder) => void;
}

export function FolderTree({
  folders,
  selectedId,
  onSelect,
  onCreateChild,
  onRename,
  onDelete,
}: FolderTreeProps) {
  const childrenByParent = new Map<number | null, Folder[]>();
  for (const folder of folders) {
    const list = childrenByParent.get(folder.parent_folder_id) ?? [];
    list.push(folder);
    childrenByParent.set(folder.parent_folder_id, list);
  }
  for (const list of childrenByParent.values()) {
    list.sort((first, second) =>
      first.folder_name.localeCompare(second.folder_name, "id"),
    );
  }

  function renderNodes(parentId: number | null, depth: number) {
    return (childrenByParent.get(parentId) ?? []).map((folder) => (
      <li key={folder.id}>
        <div
          className={cn(
            "group flex items-center gap-1 rounded-md pr-1 transition-colors",
            selectedId === folder.id
              ? "bg-coral-50 text-brand-hover"
              : "text-fg-secondary hover:bg-surface-tint",
          )}
        >
          <button
            type="button"
            onClick={() => onSelect(folder.id)}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-2 pr-1 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            style={{ paddingLeft: `${depth * 16 + 8}px` }}
          >
            <FolderIcon
              className={cn(
                "size-4 shrink-0",
                selectedId === folder.id ? "text-brand" : "text-fg-subtle",
              )}
              aria-hidden
            />
            <span className="truncate">{folder.folder_name}</span>
            <Badge variant="secondary" className="ml-auto shrink-0">
              {folder.file_count}
            </Badge>
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Aksi folder ${folder.folder_name}`}
                className="size-8 shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
              >
                <MoreHorizontal className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onCreateChild(folder.id)}>
                <FolderPlus className="size-4" aria-hidden />
                Subfolder baru
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onRename(folder)}>
                <Pencil className="size-4" aria-hidden />
                Ubah folder
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onDelete(folder)}>
                <Trash2 className="size-4" aria-hidden />
                Hapus folder
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {renderNodes(folder.id, depth + 1).length > 0 && (
          <ul className="space-y-0.5">
            {renderNodes(folder.id, depth + 1)}
          </ul>
        )}
      </li>
    ));
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
          selectedId === null
            ? "bg-coral-50 text-brand-hover"
            : "text-fg-secondary hover:bg-surface-tint",
        )}
      >
        <FolderIcon
          className={cn(
            "size-4",
            selectedId === null ? "text-brand" : "text-fg-subtle",
          )}
          aria-hidden
        />
        Semua berkas
      </button>

      <ul className="space-y-0.5">{renderNodes(null, 0)}</ul>
    </div>
  );
}
