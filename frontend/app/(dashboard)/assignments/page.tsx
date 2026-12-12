"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Calendar,
  Loader2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Eye,
} from "lucide-react";
import { format, parseISO, isPast } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toast } from "sonner";

import { AssignmentDetailDialog } from "@/components/assignments/assignment-detail-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { ApiError, assignmentsApi } from "@/lib/api";
import type { Assignment, AssignmentCreate } from "@/types/assignment";
import type { Course } from "@/types/course";
import { coursesApi } from "@/lib/api";

const tabs = [
  { value: "all", label: "Semua" },
  { value: "not_started", label: "Belum dimulai" },
  { value: "in_progress", label: "Dikerjakan" },
  { value: "completed", label: "Selesai" },
  { value: "upcoming", label: "Mendatang" },
  { value: "overdue", label: "Terlambat" },
];

const priorityLabels: Record<string, string> = {
  high: "Tinggi",
  medium: "Sedang",
  low: "Rendah",
};

const priorityVariants: Record<string, "default" | "warning" | "danger"> = {
  high: "danger",
  medium: "warning",
  low: "default",
};

const statusLabels: Record<string, string> = {
  not_started: "Belum dimulai",
  in_progress: "Dikerjakan",
  completed: "Selesai",
};

const statusVariants: Record<string, "default" | "success" | "warning" | "secondary"> = {
  not_started: "secondary",
  in_progress: "warning",
  completed: "success",
};

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [detailId, setDetailId] = useState<number | null>(null);
  const pageSize = 10;

  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Form states
  const [formData, setFormData] = useState<AssignmentCreate>({
    course_id: 0,
    title: "",
    description: "",
    due_date: new Date().toISOString().split("T")[0],
    priority: "medium",
    status: "not_started",
  });

  const [formErrors, setFormErrors] = useState<Partial<AssignmentCreate>>({});
  const [submitting, setSubmitting] = useState(false);

  // Fetch data
  const fetchData = useCallback(async () => {
    try {
      const courseId =
        courseFilter !== "all" ? Number(courseFilter) : undefined;

      let assignmentsRes;
      if (tab === "overdue") {
        assignmentsRes = await assignmentsApi.overdue({
          course_id: courseId,
          page,
          page_size: pageSize,
        });
      } else if (tab === "upcoming") {
        assignmentsRes = await assignmentsApi.upcoming({
          course_id: courseId,
          page,
          page_size: pageSize,
        });
      } else {
        assignmentsRes = await assignmentsApi.list({
          course_id: courseId,
          status: tab !== "all" ? tab : undefined,
          page,
          page_size: pageSize,
        });
      }

      const coursesRes = await coursesApi.list({ page_size: 100 });
      setAssignments(assignmentsRes.items);
      setTotal(assignmentsRes.total);
      setCourses(coursesRes.items);
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat memuat daftar tugas.",
      );
    } finally {
      setLoading(false);
    }
  }, [courseFilter, page, tab]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat ulang saat tab, filter, atau halaman berubah
    void fetchData();
  }, [fetchData]);

  // Reset form
  const resetForm = () => {
    setFormData({
      course_id: courses[0]?.id || 0,
      title: "",
      description: "",
      due_date: new Date().toISOString().split("T")[0],
      priority: "medium",
      status: "not_started",
    });
    setFormErrors({});
    setEditingAssignment(null);
  };

  // Validate form
  const validateForm = (data: AssignmentCreate) => {
    const errors: Partial<Record<keyof AssignmentCreate, string>> = {};
    if (!data.title.trim()) errors.title = "Judul tugas wajib diisi";
    if (!data.course_id || data.course_id === 0) errors.course_id = "Mata kuliah wajib dipilih";
    if (!data.due_date) errors.due_date = "Tenggat wajib diisi";
    setFormErrors(errors as Partial<AssignmentCreate>);
    return Object.keys(errors).length === 0;
  };
  
  // Handle submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(formData)) return;

    setSubmitting(true);
    try {
      if (editingAssignment) {
        await assignmentsApi.update(editingAssignment.id, formData);
        toast.success("Tugas diperbarui.");
      } else {
        await assignmentsApi.create(formData);
        toast.success("Tugas ditambahkan.");
      }
      setShowCreateDialog(false);
      fetchData();
    } catch (caught) {
      toast.error(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat menyimpan tugas.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await assignmentsApi.delete(deletingId);
      toast.success("Tugas dihapus.");
      setShowDeleteConfirm(false);
      setDeletingId(null);
      fetchData();
    } catch (caught) {
      toast.error(
        caught instanceof ApiError
          ? caught.message
          : "Tidak dapat menghapus tugas.",
      );
    }
  };

  // Server already applies the tab/status filter; sort overdue items first.
  const sortedAssignments = [...assignments].sort((a, b) => {
    const aOverdue = a.is_overdue && a.status !== "completed";
    const bOverdue = b.is_overdue && b.status !== "completed";
    if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
    return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tugas"
        description="Catat tenggat, prioritas, dan status pengerjaan tugas akademik."
        actions={
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button onClick={() => { resetForm(); setShowCreateDialog(true); }}>
                <Plus className="size-4" aria-hidden />
                Tambah Tugas
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingAssignment ? "Edit Tugas" : "Tambah Tugas Baru"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="course_id">Mata Kuliah *</Label>
                  <Select value={String(formData.course_id)} onValueChange={(v) => setFormData({ ...formData, course_id: Number(v) })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih mata kuliah" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.course_name || "-"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.course_id && <p className="text-sm text-red-600">{formErrors.course_id}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">Judul Tugas *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Contoh: Tugas Integral Parsial"
                    className={cn(
                      formErrors.title && "border-red-500 focus-visible:ring-red-500",
                    )}
                  />
                  {formErrors.title && <p className="text-sm text-red-600">{formErrors.title}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea
                    id="description"
                    value={formData.description || ""}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Deskripsi singkat tugas..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="due_date">Tenggat *</Label>
                    <Input
                      id="due_date"
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      
                    />
                    {formErrors.due_date && <p className="text-sm text-red-600">{formErrors.due_date}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="priority">Prioritas</Label>
                    <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v as "low" | "medium" | "high" })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Rendah</SelectItem>
                        <SelectItem value="medium">Sedang</SelectItem>
                        <SelectItem value="high">Tinggi</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {editingAssignment && (
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as "not_started" | "in_progress" | "completed" })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_started">Belum dimulai</SelectItem>
                        <SelectItem value="in_progress">Dikerjakan</SelectItem>
                        <SelectItem value="completed">Selesai</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <DialogFooter>
                  <Button type="button" variant="secondary" onClick={() => setShowCreateDialog(false)}>
                    Batal
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                        Menyimpan...
                      </>
                    ) : (
                      editingAssignment ? "Simpan Perubahan" : "Tambah Tugas"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Course filter */}
      <div className="liquid-glass-inset flex flex-wrap items-center gap-2 rounded-xl p-3">
        <Select
          value={courseFilter}
          onValueChange={(value) => {
            setCourseFilter(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="liquid-glass-control w-56" aria-label="Filter mata kuliah">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua mata kuliah</SelectItem>
            {courses.map((course) => (
              <SelectItem key={course.id} value={String(course.id)}>
                {course.course_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && (
        <div className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract rounded-xl p-4 text-sm text-red-700">
          <p>{error}</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={() => void fetchData()}
          >
            Coba lagi
          </Button>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(v) => { setTab(v); setPage(1); }}>
        <TabsList aria-label="Filter status tugas" className="liquid-glass-inset w-full justify-start overflow-x-auto sm:w-auto">
          {tabs.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((item) => (
          <TabsContent key={item.value} value={item.value}>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="size-8 animate-spin text-brand" aria-hidden />
              </div>
            ) : error ? null : sortedAssignments.length === 0 ? (
              <EmptyState
                icon={FileText}
                mascot={tab === "overdue" ? "overdue" : "empty-assignments"}
                title="Belum ada tugas"
                description={
                  tab === "overdue"
                    ? "Tidak ada tugas yang terlambat."
                    : tab === "upcoming"
                    ? "Tidak ada tugas mendatang."
                    : tab === "all"
                    ? "Tambah tugas pertama Anda untuk memulai."
                    : `Tidak ada tugas dengan status "${item.label.toLowerCase()}".`
                }
                action={
                  <Button onClick={() => { resetForm(); setShowCreateDialog(true); }}>
                    <Plus className="size-4" aria-hidden />
                    Tambah Tugas
                  </Button>
                }
                className="liquid-glass-empty-state rounded-xl"
              />
            ) : (
              <div className="space-y-4">
                {/* Table */}
                <Card className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract">
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[40%]">Tugas</TableHead>
                          <TableHead className="w-[15%]">Mata Kuliah</TableHead>
                          <TableHead className="w-[15%]">Tenggat</TableHead>
                          <TableHead className="w-[10%]">Prioritas</TableHead>
                          <TableHead className="w-[10%]">Status</TableHead>
                          <TableHead className="w-[10%] text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sortedAssignments.map((assignment) => (
                          <TableRow key={assignment.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-fg">{assignment.title}</p>
                                {assignment.description && (
                                  <p className="text-sm text-fg-muted line-clamp-1">{assignment.description}</p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-fg-secondary">
                                {assignment.course_name || "-"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Calendar className="size-4 text-fg-subtle" aria-hidden />
                                <span className={isPast(parseISO(assignment.due_date)) && assignment.status !== "completed" ? "text-red-600 font-medium" : "text-fg-secondary"}>
                                  {format(parseISO(assignment.due_date), "d MMM yyyy", { locale: localeId })}
                                </span>
                                {assignment.is_overdue && assignment.status !== "completed" && (
                                  <Badge variant="danger" className="text-xs ml-1">Terlambat</Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={priorityVariants[assignment.priority]}>
                                {priorityLabels[assignment.priority]}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusVariants[assignment.status]}>
                                {statusLabels[assignment.status]}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
                                    <ChevronDown className="size-4" aria-hidden />
                                    <span className="sr-only">Menu aksi</span>
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => setDetailId(assignment.id)}
                                  >
                                    <Eye className="size-4" aria-hidden />
                                    Detail & lampiran
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setFormData({
                                        course_id: assignment.course_id,
                                        title: assignment.title,
                                        description: assignment.description || "",
                                        due_date: assignment.due_date.split("T")[0],
                                        priority: assignment.priority,
                                        status: assignment.status,
                                      });
                                      setEditingAssignment(assignment);
                                      setShowCreateDialog(true);
                                    }}
                                  >
                                    <Edit className="size-4" aria-hidden />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setDeletingId(assignment.id);
                                      setShowDeleteConfirm(true);
                                    }}
                                    className="text-red-600 focus:text-red-700"
                                  >
                                    <Trash2 className="size-4" aria-hidden />
                                    Hapus
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                {/* Pagination */}
                {total > pageSize && (
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-fg-muted">
                      Menampilkan {((page - 1) * pageSize) + 1} - {Math.min(page * pageSize, total)} dari {total}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                      >
                        <ChevronLeft className="size-4" aria-hidden />
                        Sebelumnya
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPage((p) => Math.min(Math.ceil(total / pageSize), p + 1))}
                        disabled={page >= Math.ceil(total / pageSize)}
                      >
                        Selanjutnya
                        <ChevronRight className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        ))}

        {/* Delete confirmation dialog */}
        <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hapus Tugas</DialogTitle>
            </DialogHeader>
            <p className="text-fg-secondary">Apakah Anda yakin ingin menghapus tugas ini? Tindakan ini tidak dapat dibatalkan.</p>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
                Batal
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Hapus
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Tabs>

      {detailId !== null && (
        <AssignmentDetailDialog
          assignmentId={detailId}
          open
          onOpenChange={(open) => {
            if (!open) setDetailId(null);
          }}
          onChanged={fetchData}
        />
      )}
    </div>
  );
}
