import { apiDownload } from "@/lib/api";
import type { FileItem, Folder } from "@/types/file";

export function extensionOf(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

export function folderPath(folders: Folder[], folderId: number | null): string {
  if (folderId === null) {
    return "Tanpa folder";
  }

  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const parts: string[] = [];
  let cursor = byId.get(folderId);
  const visited = new Set<number>();

  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    parts.unshift(cursor.folder_name);
    cursor =
      cursor.parent_folder_id !== null
        ? byId.get(cursor.parent_folder_id)
        : undefined;
  }

  return parts.length > 0 ? parts.join(" / ") : "Tanpa folder";
}

export async function downloadFile(
  file: Pick<FileItem, "id" | "display_filename">,
): Promise<void> {
  const blob = await apiDownload(`/api/files/${file.id}/download`);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.display_filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

const PREVIEWABLE_EXTENSIONS = new Set([
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
]);

export function isPreviewable(extension: string): boolean {
  return PREVIEWABLE_EXTENSIONS.has(extension.toLowerCase());
}

export const FILE_TYPE_OPTIONS = [
  { value: "pdf", label: "PDF" },
  { value: "docx", label: "Word (DOCX)" },
  { value: "pptx", label: "PowerPoint (PPTX)" },
  { value: "xlsx", label: "Excel (XLSX)" },
  { value: "txt", label: "Teks (TXT)" },
  { value: "md", label: "Markdown" },
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPG" },
  { value: "jpeg", label: "JPEG" },
  { value: "webp", label: "WEBP" },
] as const;
