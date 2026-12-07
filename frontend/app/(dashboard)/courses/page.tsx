import { BookOpen } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export default function CoursesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Mata Kuliah"
        description="Kelola mata kuliah per semester, lengkap dengan kode, warna, dan statistik berkas."
      />

      <EmptyState
        icon={BookOpen}
        title="Belum ada mata kuliah"
        description="Mata kuliah yang Anda buat akan tampil di sini beserta jumlah berkas dan penggunaan penyimpanannya."
      />
    </div>
  );
}
