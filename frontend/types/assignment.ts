export interface Assignment {
  id: number;
  user_id: number;
  course_id: number;
  course_name: string | null;
  course_code: string | null;
  title: string;
  description: string | null;
  due_date: string;
  priority: "low" | "medium" | "high";
  status: "not_started" | "in_progress" | "completed";
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface AssignmentDetail extends Assignment {
  files: Array<{
    id: number;
    course_id: number | null;
    course_name: string | null;
    folder_id: number | null;
    folder_name: string | null;
    original_filename: string;
    display_filename: string;
    extension: string;
    mime_type: string;
    file_size: number;
    sha256_hash: string;
    document_type: string | null;
    status: string;
    extraction_status: string | null;
    extraction_page_count: number | null;
    extraction_error: string | null;
    uploaded_at: string;
    updated_at: string;
  }>;
}

export interface AssignmentList {
  items: Assignment[];
  total: number;
  page: number;
  page_size: number;
}

export interface AssignmentCreate {
  course_id: number;
  title: string;
  description?: string;
  due_date: string;
  priority: "low" | "medium" | "high";
  status: "not_started" | "in_progress" | "completed";
}

export interface AssignmentUpdate {
  title?: string;
  description?: string;
  due_date?: string;
  priority?: "low" | "medium" | "high";
  status?: "not_started" | "in_progress" | "completed";
}