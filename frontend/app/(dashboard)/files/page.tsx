import { FolderOpen, UploadCloud } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export default function FilesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Semua Berkas"
        description="Telusuri seluruh berkas akademik, filter berdasarkan mata kuliah atau jenis, lalu kelola metadatanya."
      />

      <EmptyState
        icon={FolderOpen}
        title="Belum ada berkas"
        description="Berkas yang diunggah ke CampusVault akan muncul di sini. Anda bisa mulai dari Upload Center."
        action={
          <Button asChild variant="secondary">
            <Link href="/uploads">
              <UploadCloud className="size-4" aria-hidden />
              Buka Upload Center
            </Link>
          </Button>
        }
      />
    </div>
  );
}
