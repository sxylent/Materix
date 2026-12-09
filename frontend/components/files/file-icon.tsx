import {
  File,
  FileArchive,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface FileVisual {
  icon: LucideIcon;
  className: string;
}

const extensionMap: Record<string, FileVisual> = {
  pdf: { icon: FileText, className: "bg-red-50 text-red-600" },
  doc: { icon: FileText, className: "bg-blue-50 text-blue-600" },
  docx: { icon: FileText, className: "bg-blue-50 text-blue-600" },
  ppt: { icon: Presentation, className: "bg-orange-50 text-orange-600" },
  pptx: { icon: Presentation, className: "bg-orange-50 text-orange-600" },
  xls: { icon: FileSpreadsheet, className: "bg-emerald-50 text-emerald-600" },
  xlsx: { icon: FileSpreadsheet, className: "bg-emerald-50 text-emerald-600" },
  txt: { icon: FileText, className: "bg-surface-muted text-fg-secondary" },
  md: { icon: FileCode, className: "bg-surface-muted text-fg-secondary" },
  png: { icon: FileImage, className: "bg-violet-50 text-violet-600" },
  jpg: { icon: FileImage, className: "bg-violet-50 text-violet-600" },
  jpeg: { icon: FileImage, className: "bg-violet-50 text-violet-600" },
  webp: { icon: FileImage, className: "bg-violet-50 text-violet-600" },
  gif: { icon: FileImage, className: "bg-violet-50 text-violet-600" },
  zip: { icon: FileArchive, className: "bg-amber-50 text-amber-600" },
};

const fallback: FileVisual = {
  icon: File,
  className: "bg-surface-muted text-fg-secondary",
};

export function FileIcon({
  extension,
  className,
}: {
  extension: string;
  className?: string;
}) {
  const visual = extensionMap[extension.toLowerCase()] ?? fallback;
  const Icon = visual.icon;

  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg",
        visual.className,
        className,
      )}
    >
      <Icon className="size-4.5" aria-hidden />
    </span>
  );
}
