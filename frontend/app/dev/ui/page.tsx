"use client";

import * as React from "react";
import { Inbox, Plus } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar, FilterField } from "@/components/ui/filter-bar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PreviewRow {
  id: string;
  name: string;
  type: string;
}

const previewRows: PreviewRow[] = [
  { id: "1", name: "Contoh Berkas A", type: "PDF" },
  { id: "2", name: "Contoh Berkas B", type: "DOCX" },
];

export default function DevUiPage() {
  const [tab, setTab] = React.useState("satu");
  const [selectValue, setSelectValue] = React.useState("a");
  const [page, setPage] = React.useState(1);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const columns: DataTableColumn<PreviewRow>[] = [
    { key: "name", header: "Nama", render: (row) => row.name, sortable: true },
    { key: "type", header: "Jenis", render: (row) => <Badge variant="outline">{row.type}</Badge> },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
      <PageHeader
        title="Pratinjau Komponen"
        description="Halaman internal untuk memeriksa primitif UI. Tidak tautan navigasi publik dan akan dihapus sebelum rilis."
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Button</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button>Utama</Button>
          <Button variant="secondary">Sekunder</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Hapus</Button>
          <Button variant="link">Tautan</Button>
          <Button size="sm">Kecil</Button>
          <Button size="icon" aria-label="Tambah">
            <Plus className="size-4" aria-hidden />
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Badge</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge variant="secondary">Sekunder</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="success">Berhasil</Badge>
          <Badge variant="warning">Peringatan</Badge>
          <Badge variant="danger">Bahaya</Badge>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Form</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="preview-input">Judul</Label>
            <Input id="preview-input" placeholder="Masukkan judul" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="preview-select">Pilihan</Label>
            <Select value={selectValue} onValueChange={setSelectValue}>
              <SelectTrigger id="preview-select">
                <SelectValue placeholder="Pilih opsi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">Opsi A</SelectItem>
                <SelectItem value="b">Opsi B</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="preview-textarea">Catatan</Label>
            <Textarea id="preview-textarea" placeholder="Tulis catatan" />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Filter bar</h2>
        <FilterBar>
          <FilterField label="Mata kuliah" htmlFor="preview-filter">
            <Select value={selectValue} onValueChange={setSelectValue}>
              <SelectTrigger id="preview-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">Semua mata kuliah</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Jenis">
            <Select value={selectValue} onValueChange={setSelectValue}>
              <SelectTrigger aria-label="Jenis berkas">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">Semua jenis</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterBar>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Card</h2>
        <Card>
          <CardHeader>
            <CardTitle>Judul kartu</CardTitle>
            <CardDescription>Deskripsi singkat isi kartu.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-600">Konten kartu contoh.</p>
          </CardContent>
          <CardFooter>
            <Button size="sm">Aksi</Button>
          </CardFooter>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Progress & Skeleton</h2>
        <Progress value={42} aria-label="Contoh progres" />
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Tabs</h2>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Contoh tab">
            <TabsTrigger value="satu">Satu</TabsTrigger>
            <TabsTrigger value="dua">Dua</TabsTrigger>
          </TabsList>
          <TabsContent value="satu">Konten tab satu.</TabsContent>
          <TabsContent value="dua">Konten tab dua.</TabsContent>
        </Tabs>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Table & Pagination</h2>
        <Card>
          <DataTable
            columns={columns}
            rows={previewRows}
            getRowKey={(row) => row.id}
            caption="Contoh tabel data"
          />
          <Pagination page={page} pageSize={10} total={2} onPageChange={setPage} />
        </Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kolom</TableHead>
              <TableHead>Nilai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Contoh</TableCell>
              <TableCell>Nilai</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Overlay</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Buka dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Judul dialog</DialogTitle>
                <DialogDescription>Deskripsi dialog contoh.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="secondary">Batal</Button>
                <Button>Simpan</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
            Buka konfirmasi
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary">Buka menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Menu</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => toast("Aksi menu dipilih")}>
                Aksi satu
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => toast("Aksi menu kedua")}>
                Aksi dua
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="secondary">Arahkan kursor</Button>
              </TooltipTrigger>
              <TooltipContent>Contoh tooltip</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Button variant="secondary" onClick={() => toast.success("Contoh notifikasi")}>
            Tampilkan toast
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Empty state</h2>
        <EmptyState
          icon={Inbox}
          title="Belum ada data"
          description="Contoh tampilan saat daftar kosong."
        />
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Contoh konfirmasi"
        description="Dialog konfirmasi untuk tindakan yang membutuhkan persetujuan."
        confirmLabel="Setuju"
        destructive
        onConfirm={() => toast("Dikonfirmasi")}
      />
    </div>
  );
}
