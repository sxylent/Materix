"use client";

import { FileUp, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileIcon } from "@/components/files/file-icon";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

const ACCEPTED_EXTENSIONS = [
  "pdf",
  "docx",
  "pptx",
  "xlsx",
  "txt",
  "md",
  "png",
  "jpg",
  "jpeg",
  "webp",
];

function extensionOf(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

export function UploadDropzone() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  function addFiles(incoming: FileList | null) {
    if (!incoming) {
      return;
    }

    const accepted = Array.from(incoming).filter((file) =>
      ACCEPTED_EXTENSIONS.includes(extensionOf(file.name)),
    );

    setFiles((current) => {
      const existing = new Set(current.map((file) => `${file.name}:${file.size}`));
      const unique = accepted.filter(
        (file) => !existing.has(`${file.name}:${file.size}`),
      );
      return [...current, ...unique];
    });
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors",
            dragging
              ? "border-indigo-400 bg-indigo-50/60"
              : "border-zinc-300 bg-zinc-50/60",
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <UploadCloud className="size-6" aria-hidden />
          </span>
          <p className="mt-4 text-sm font-semibold text-zinc-900">
            Tarik dan lepas berkas di sini
          </p>
          <p className="mt-1 max-w-md text-sm text-zinc-500">
            Mendukung PDF, DOCX, PPTX, XLSX, TXT, Markdown, dan gambar. Anda dapat
            memilih beberapa berkas sekaligus.
          </p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => inputRef.current?.click()}
          >
            <FileUp className="size-4" aria-hidden />
            Pilih berkas
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(",")}
            className="hidden"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-700">
                {files.length} berkas dipilih
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFiles([])}
                className="text-zinc-500"
              >
                Kosongkan
              </Button>
            </div>

            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${index}`}
                  className="flex items-center gap-3 px-3 py-2.5"
                >
                  <FileIcon extension={extensionOf(file.name)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-800">
                      {file.name}
                    </p>
                    <p className="text-xs text-zinc-500">{formatBytes(file.size)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus ${file.name} dari daftar`}
                    onClick={() =>
                      setFiles((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    <Trash2 className="size-4 text-zinc-500" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>

            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
              Berkas belum diunggah ke server. Proses penyimpanan dan analisis
              dokumen akan tersedia setelah backend berkas diaktifkan.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
