import { Badge } from "@/components/ui/badge";

const statusMap: Record<
  string,
  { label: string; variant: "secondary" | "success" | "warning" | "danger" | "outline" }
> = {
  uploaded: { label: "Terunggah", variant: "secondary" },
  processing: { label: "Diproses", variant: "warning" },
  ready: { label: "Siap", variant: "success" },
  failed: { label: "Gagal", variant: "danger" },
  pending: { label: "Menunggu", variant: "warning" },
  empty: { label: "Teks kosong", variant: "secondary" },
  unsupported: { label: "Tidak didukung", variant: "outline" },
  accepted: { label: "Diterima", variant: "success" },
  rejected: { label: "Ditolak", variant: "danger" },
  edited: { label: "Diedit", variant: "secondary" },
  not_started: { label: "Belum dimulai", variant: "secondary" },
  in_progress: { label: "Dikerjakan", variant: "warning" },
  completed: { label: "Selesai", variant: "success" },
};

export function StatusBadge({ status }: { status: string }) {
  const entry = statusMap[status];

  if (!entry) {
    return <Badge variant="outline">{status}</Badge>;
  }

  return <Badge variant={entry.variant}>{entry.label}</Badge>;
}
