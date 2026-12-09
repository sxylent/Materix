import type { Assignment } from "@/types/assignment";
import type { Course } from "@/types/course";
import type { FileItem } from "@/types/file";

export interface DashboardStats {
  total_files: number;
  total_courses: number;
  total_semesters: number;
  total_folders: number;
  storage_bytes: number;
  unorganized_files: number;
  pending_classifications: number;
  overdue_assignments: number;
  upcoming_assignments: number;
  active_semester_name: string | null;
}

export interface DashboardData {
  stats: DashboardStats;
  recent_files: FileItem[];
  upcoming_assignments: Assignment[];
  overdue_assignments: Assignment[];
  courses: Course[];
}
