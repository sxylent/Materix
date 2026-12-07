"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, apiFetch } from "@/lib/api";
import type { Folder } from "@/types/file";

interface FolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: number;
  folders: Folder[];
  folder?: Folder | null;
  defaultParentId?: number | null;
  onSaved: () => void;
}

function descendantIds(folders: Folder[], rootId: number): Set<number> {
  const children = new Map<number, Folder[]>();
  for (const folder of folders) {
    if (folder.parent_folder_id !== null) {
      const list = children.get(folder.parent_folder_id) ?? [];
      list.push(folder);
      children.set(folder.parent_folder_id, list);
    }
  }

  const result = new Set<number>();
  const stack = [rootId];
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined) {
      continue;
    }
    for (const child of children.get(current) ?? []) {
      if (!result.has(child.id)) {
        result.add(child.id);
        stack.push(child.id);
      }
    }
  }
  return result;
}

export function FolderDialog({
  open,
  onOpenChange,
  courseId,
  folders,
  folder,
  defaultParentId = null,
  onSaved,
}: FolderDialogProps) {
  const editing = folder != null;
  const [name, setName] = useState(folder?.folder_name ?? "");
  const [parentId, setParentId] = useState(
    folder?.parent_folder_id != null
      ? String(folder.parent_folder_id)
      : defaultParentId != null
        ? String(defaultParentId)
        : "none",
  );
  const [submitting, setSubmitting] = useState(false);

  const excluded = editing
    ? new Set([folder.id, ...descendantIds(folders, folder.id)])
    : new Set<number>();
  const parentOptions = folders.filter((item) => !excluded.has(item.id));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    const payload = {
      folder_name: name,
      parent_folder_id: parentId === "none" ? null : Number(parentId),
    };

    try {
      if (editing) {
        await apiFetch<Folder>(`/api/folders/${folder.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch<Folder>("/api/folders", {
          method: "POST",
          body: JSON.stringify({ course_id: courseId, ...payload }),
        });
      }
      toast.success(editing ? "Folder diperbarui." : "Folder dibuat.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Tidak dapat menyimpan folder.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah folder" : "Folder baru"}</DialogTitle>
          <DialogDescription>
            Folder dapat bersarang. Nama folder harus unik di dalam satu mata
            kuliah.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="folder-name">Nama folder</Label>
            <Input
              id="folder-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Materi Pertemuan"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="folder-parent">Folder induk</Label>
            <Select value={parentId} onValueChange={setParentId}>
              <SelectTrigger id="folder-parent">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tanpa induk (tingkat teratas)</SelectItem>
                {parentOptions.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.folder_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
