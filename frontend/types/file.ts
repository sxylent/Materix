export interface Folder {
  id: number;
  course_id: number;
  parent_folder_id: number | null;
  folder_name: string;
  file_count: number;
  created_at: string;
  updated_at: string;
}

export type ExtractionStatus =
  | "pending"
  | "processing"
  | "success"
  | "empty"
  | "unsupported"
  | "failed";

export interface FileItem {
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
  extraction_status: ExtractionStatus | null;
  extraction_page_count: number | null;
  extraction_error: string | null;
  uploaded_at: string;
  updated_at: string;
}

export interface ExtractionDetail {
  file_id: number;
  extracted_text: string;
  extraction_status: ExtractionStatus;
  page_count: number | null;
  extraction_error: string | null;
  processed_at: string | null;
}

/** Mirrors `FileListResponse` on the backend. */
export interface FileList {
  items: FileItem[];
  total: number;
  page: number;
  page_size: number;
}

export type UploadStatus = "uploaded" | "duplicate" | "rejected";

/** Mirrors `UploadResult` on the backend. */
export interface UploadResult {
  status: UploadStatus;
  original_filename: string;
  file: FileItem | null;
  duplicate_of: number | null;
  error: string | null;
}

/** Mirrors `UploadResponse` on the backend. */
export interface UploadResponse {
  results: UploadResult[];
}
