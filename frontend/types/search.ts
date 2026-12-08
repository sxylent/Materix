export interface SearchResultItem {
  id: number;
  display_filename: string;
  original_filename: string;
  extension: string;
  mime_type: string;
  file_size: number;
  course_id: number | null;
  course_name: string | null;
  folder_id: number | null;
  document_type: string | null;
  topic: string | null;
  extraction_status: string | null;
  snippet: string;
  uploaded_at: string;
  updated_at: string;
}

export interface SearchResponse {
  items: SearchResultItem[];
  total: number;
  page: number;
  page_size: number;
  query: string;
  engine: "fts5" | "like" | "none";
}
