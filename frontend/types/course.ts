export interface Semester {
  id: number;
  name: string;
  academic_year: string;
  term: string;
  is_active: boolean;
  course_count: number;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: number;
  semester_id: number;
  semester_name: string;
  course_name: string;
  course_code: string;
  description: string | null;
  color: string;
  file_count: number;
  storage_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface CourseList {
  items: Course[];
  total: number;
  page: number;
  page_size: number;
}
