import { Badge } from "@/components/ui/badge";
import type { ExtractionStatus } from "@/types/file";

export const EXTRACTION_LABELS: Record<ExtractionStatus, string> = {
  pending: "Menunggu ekstraksi",
  processing: "Sedang diekstrak",
  success: "Terekstrak",
  empty: "Tanpa teks",
  unsupported: "Tidak didukung",
  failed: "Gagal ekstraksi",
};

const VARIANTS: Record<
  ExtractionStatus,
  "success" | "warning" | "danger" | "secondary" | "outline"
> = {
  pending: "outline",
  processing: "secondary",
  success: "success",
  empty: "warning",
  unsupported: "outline",
  failed: "danger",
};

export function ExtractionBadge({
  status,
  pageCount,
}: {
  status: ExtractionStatus | null;
  pageCount?: number | null;
}) {
  if (!status) {
    return <span className="text-xs text-fg-subtle">—</span>;
  }

  return (
    <Badge variant={VARIANTS[status]}>
      {EXTRACTION_LABELS[status]}
      {status === "success" && pageCount ? ` · ${pageCount} hlm` : ""}
    </Badge>
  );
}
