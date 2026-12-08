import type { BadgeProps } from "@/components/ui/badge";
import type { ConfidenceLabel } from "@/types/classification";

export const CONFIDENCE_LABELS: Record<ConfidenceLabel, string> = {
  clear: "Jelas",
  ambiguous: "Ambigu",
  uncertain: "Belum pasti",
};

export const CONFIDENCE_VARIANTS: Record<
  ConfidenceLabel,
  NonNullable<BadgeProps["variant"]>
> = {
  clear: "success",
  ambiguous: "warning",
  uncertain: "secondary",
};

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  lecture_material: "Materi Kuliah",
  presentation: "Presentasi",
  assignment: "Tugas",
  quiz: "Kuis",
  exam: "Ujian",
  personal_notes: "Catatan Pribadi",
  reference: "Referensi",
  other: "Lainnya",
};

export const DOCUMENT_TYPE_OPTIONS = Object.entries(DOCUMENT_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const METHOD_LABELS: Record<string, string> = {
  rule_based: "Rule-based lokal",
  ml: "Model ML lokal",
  hybrid: "Rule-based + ML",
};

export function documentTypeLabel(value: string | null | undefined): string {
  if (!value) {
    return "Belum terdeteksi";
  }
  return DOCUMENT_TYPE_LABELS[value] ?? value;
}

export function formatSignalScore(score: number | null): string {
  if (score === null || score <= 0) {
    return "—";
  }
  return score.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}
