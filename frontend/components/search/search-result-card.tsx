"use client";

import { Download, Eye, FileWarning } from "lucide-react";
import { Fragment } from "react";
import { toast } from "sonner";

import { FileIcon } from "@/components/files/file-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError } from "@/lib/api";
import { documentTypeLabel } from "@/lib/classification";
import { downloadFile, isPreviewable } from "@/lib/files";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { SearchResultItem } from "@/types/search";

interface SearchResultCardProps {
  item: SearchResultItem;
  onPreview: () => void;
}

function HighlightedSnippet({ value }: { value: string }) {
  const parts = value.split(/(<mark>.*?<\/mark>)/gi);

  return (
    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-fg-secondary">
      {parts.map((part, index) => {
        const match = /^<mark>([\s\S]*)<\/mark>$/i.exec(part);
        if (match) {
          return (
            <mark
              key={index}
              className="rounded bg-amber-100 px-0.5 text-fg"
            >
              {match[1]}
            </mark>
          );
        }
        return <Fragment key={index}>{part}</Fragment>;
      })}
    </p>
  );
}

export function SearchResultCard({ item, onPreview }: SearchResultCardProps) {
  const previewable = isPreviewable(item.extension);

  async function handleDownload() {
    try {
      await downloadFile(item);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Tidak dapat mengunduh berkas.",
      );
    }
  }

  return (
    <Card className="liquid-glass-panel">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <FileIcon extension={item.extension} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-fg">
              {item.display_filename}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">
                {item.course_name ?? "Tanpa mata kuliah"}
              </Badge>
              <Badge variant="secondary">
                {documentTypeLabel(item.document_type)}
              </Badge>
              <Badge variant="outline">{item.extension.toUpperCase()}</Badge>
              {item.topic && <Badge variant="secondary">{item.topic}</Badge>}
            </div>
            <HighlightedSnippet value={item.snippet} />
            <p className="mt-2 text-xs text-fg-muted">
              {formatBytes(item.file_size)} · Diunggah{" "}
              {formatDateTime(item.uploaded_at)}
              {item.original_filename !== item.display_filename
                ? ` · Asli: ${item.original_filename}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
          <Button
            size="sm"
            onClick={onPreview}
            disabled={!previewable}
            title={
              previewable
                ? undefined
                : "Pratinjau hanya untuk PDF dan gambar. Unduh untuk membuka."
            }
          >
            {previewable ? (
              <Eye className="size-4" aria-hidden />
            ) : (
              <FileWarning className="size-4" aria-hidden />
            )}
            Pratinjau
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void handleDownload()}
          >
            <Download className="size-4" aria-hidden />
            Unduh
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
