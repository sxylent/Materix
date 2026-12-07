import { BookOpenCheck, Layers, Sparkles } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function StudyToolsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Study Assistant"
        description="Buat ringkasan ekstraktif dan flashcard dari dokumen yang sudah diproses, tanpa mengirim data ke layanan eksternal."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Layers className="size-4.5" aria-hidden />
            </span>
            <CardTitle className="pt-2">Ringkasan ekstraktif</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-zinc-500">
              Ringkasan diambil langsung dari kalimat penting pada dokumen sumber,
              sehingga Anda dapat menelusuri kembali ke teks aslinya.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <BookOpenCheck className="size-4.5" aria-hidden />
            </span>
            <CardTitle className="pt-2">Flashcard</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-zinc-500">
              Flashcard dibuat dari istilah dan definisi yang terdeteksi di dalam
              dokumen, lalu dapat Anda sunting sebelum dipakai belajar.
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="summaries">
        <TabsList aria-label="Jenis alat belajar">
          <TabsTrigger value="summaries">Ringkasan</TabsTrigger>
          <TabsTrigger value="flashcards">Flashcard</TabsTrigger>
        </TabsList>

        <TabsContent value="summaries">
          <EmptyState
            icon={Sparkles}
            title="Belum ada ringkasan"
            description="Ringkasan dapat dibuat setelah dokumen selesai diekstrak pada tahap pemrosesan dokumen."
          />
        </TabsContent>

        <TabsContent value="flashcards">
          <EmptyState
            icon={BookOpenCheck}
            title="Belum ada flashcard"
            description="Flashcard akan muncul di sini setelah Anda membuatnya dari dokumen yang sudah diproses."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
