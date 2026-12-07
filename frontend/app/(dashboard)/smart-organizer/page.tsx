import { FileSearch, Sparkles, Tags } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

const signals = [
  {
    icon: FileSearch,
    title: "Mata kuliah",
    description:
      "Kecocokan kata kunci pada isi dokumen dengan kamus mata kuliah yang dapat dikonfigurasi.",
  },
  {
    icon: Tags,
    title: "Topik dan jenis",
    description:
      "Ekstraksi istilah penting serta pengenalan jenis dokumen dari nama dan isi berkas.",
  },
  {
    icon: Sparkles,
    title: "Nama yang disarankan",
    description:
      "Rekomendasi nama berkas yang terbaca, tetap mempertahankan ekstensi asli.",
  },
];

export default function SmartOrganizerPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Organizer"
        description="Tinjau rekomendasi klasifikasi sebelum diterapkan. Tidak ada berkas yang dipindahkan tanpa persetujuan Anda."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {signals.map((signal) => {
          const Icon = signal.icon;

          return (
            <Card key={signal.title}>
              <CardHeader className="pb-2">
                <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <CardTitle className="pt-2">{signal.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-zinc-500">
                  {signal.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <EmptyState
        icon={Sparkles}
        title="Belum ada rekomendasi"
        description="Rekomendasi akan muncul setelah berkas diunggah dan dianalisis. Anda dapat menerima, mengedit, atau menolak setiap saran."
      />
    </div>
  );
}
