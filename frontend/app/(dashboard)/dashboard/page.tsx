import { ArrowRight, BookOpen, Sparkles, UploadCloud } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

const steps = [
  {
    icon: BookOpen,
    title: "Siapkan mata kuliah",
    description:
      "Kelompokkan berkas berdasarkan semester dan mata kuliah agar mudah ditemukan kembali.",
    href: "/courses",
    action: "Buka mata kuliah",
  },
  {
    icon: UploadCloud,
    title: "Unggah berkas akademik",
    description:
      "Tambahkan PDF, dokumen, presentasi, spreadsheet, catatan, atau gambar dalam satu tempat.",
    href: "/uploads",
    action: "Buka upload center",
  },
  {
    icon: Sparkles,
    title: "Tinjau klasifikasi",
    description:
      "Periksa rekomendasi mata kuliah, topik, dan nama berkas sebelum diterapkan.",
    href: "/smart-organizer",
    action: "Buka smart organizer",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Ringkasan ruang belajar Anda akan tampil di sini setelah data pertama ditambahkan."
        actions={
          <Button asChild>
            <Link href="/uploads">
              <UploadCloud className="size-4" aria-hidden />
              Unggah berkas
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Mulai menyiapkan ruang belajar</CardTitle>
          <p className="text-sm text-zinc-500">
            Tiga langkah awal untuk merapikan berkas akademik.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div
                key={step.title}
                className="rounded-lg border border-zinc-200 p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="text-xs font-semibold text-zinc-400">
                    Langkah {index + 1}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-zinc-900">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-zinc-500">
                  {step.description}
                </p>
                <Link
                  href={step.href}
                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  {step.action}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Aktivitas terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Sparkles}
              title="Belum ada aktivitas"
              description="Unggahan, klasifikasi, dan perubahan berkas akan tercatat di sini."
              className="border-0 bg-transparent py-8"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tenggat terdekat</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={BookOpen}
              title="Belum ada tenggat"
              description="Tugas dengan tenggat terdekat akan muncul di panel ini."
              className="border-0 bg-transparent py-8"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
