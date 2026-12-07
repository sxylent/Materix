import { Suspense } from "react";

import { UploadsContent } from "./uploads-content";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function UploadsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Center"
        description="Tambahkan beberapa berkas akademik sekaligus. Anda dapat meninjau klasifikasi setelah berkas diproses."
      />

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <UploadsContent />
      </Suspense>
    </div>
  );
}
