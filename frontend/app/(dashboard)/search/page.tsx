"use client";

import { SearchX } from "lucide-react";
import { useState } from "react";

import { SearchInput } from "@/components/search/search-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useDebounce } from "@/hooks/use-debounce";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pencarian"
        description="Cari isi dokumen, nama berkas, dan topik di seluruh ruang belajar Anda."
      />

      <Card>
        <CardContent className="space-y-4 p-5">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Cari kata kunci, nama berkas, atau topik..."
            ariaLabel="Cari dokumen"
            autoFocus
          />

          {query !== "" && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span>
                Kata kunci aktif:{" "}
                <span className="font-medium text-zinc-700">{debouncedQuery}</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-zinc-500"
                onClick={() => setQuery("")}
              >
                Hapus
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <EmptyState
        icon={SearchX}
        title="Pencarian global belum aktif"
        description="Indeks pencarian dibuat dari teks dokumen yang sudah diekstrak. Setelah berkas diunggah dan diproses pada tahap berikutnya, hasil pencarian akan muncul di sini."
      />
    </div>
  );
}
