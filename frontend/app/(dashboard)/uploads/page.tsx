import { PageHeader } from "@/components/ui/page-header";
import { UploadDropzone } from "@/components/upload/upload-dropzone";

export default function UploadsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Center"
        description="Tambahkan beberapa berkas akademik sekaligus. Anda dapat meninjau klasifikasi setelah berkas diproses."
      />

      <UploadDropzone />
    </div>
  );
}
