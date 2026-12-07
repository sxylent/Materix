"use client";

import { ClipboardList } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const tabs = [
  { value: "all", label: "Semua" },
  { value: "not_started", label: "Belum dimulai" },
  { value: "in_progress", label: "Dikerjakan" },
  { value: "completed", label: "Selesai" },
];

const tabDescriptions: Record<string, string> = {
  all: "Semua tugas akan tampil di sini setelah ditambahkan.",
  not_started: "Tugas yang belum dimulai akan tampil di sini.",
  in_progress: "Tugas yang sedang dikerjakan akan tampil di sini.",
  completed: "Tugas yang sudah selesai akan tampil di sini.",
};

export default function AssignmentsPage() {
  const [tab, setTab] = useState("all");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tugas"
        description="Catat tenggat, prioritas, dan status pengerjaan tugas akademik."
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Filter status tugas" className="w-full justify-start overflow-x-auto sm:w-auto">
          {tabs.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((item) => (
          <TabsContent key={item.value} value={item.value}>
            <EmptyState
              icon={ClipboardList}
              title="Belum ada tugas"
              description={tabDescriptions[item.value]}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
