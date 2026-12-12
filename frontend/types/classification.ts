export type ConfidenceLabel = "clear" | "ambiguous" | "uncertain";
export type ClassificationStatus = "pending" | "accepted" | "rejected" | "edited";

export interface MatchedKeyword {
  keyword: string;
  weight: number;
  count: number;
}

export interface CourseExplanation {
  reason: string;
  matched_keywords: MatchedKeyword[];
  runner_up: string | null;
  runner_up_score: number | null;
  margin: number | null;
  thresholds: Record<string, number>;
  candidates: {
    course_id: number;
    course_name: string;
    score: number;
    hits: number;
  }[];
}

export interface ClassificationExplanation {
  course?: CourseExplanation;
  document_type?: {
    value: string;
    score: number;
    signals: string[];
  };
  topic_candidates?: string[];
  extraction_status?: string | null;
}

export interface ClassificationResult {
  id: number;
  file_id: number;
  original_filename: string;
  display_filename: string;
  suggested_course_id: number | null;
  suggested_course_name: string | null;
  suggested_topic: string | null;
  suggested_document_type: string | null;
  suggested_filename: string | null;
  classification_method: string;
  score: number | null;
  confidence_label: ConfidenceLabel | null;
  explanation: ClassificationExplanation | null;
  status: ClassificationStatus;
  created_at: string;
  reviewed_at: string | null;
}

export interface ClassificationList {
  items: ClassificationResult[];
  total: number;
}

export interface ClassificationResponse {
  id: number;
  file_id: number;
  original_filename: string;
  display_filename: string;
  suggested_course_id: number | null;
  suggested_course_name: string | null;
  suggested_topic: string | null;
  suggested_document_type: string | null;
  suggested_filename: string | null;
  classification_method: string;
  score: number | null;
  confidence_label: string | null;
  explanation: Record<string, unknown> | null;
  status: string;
  created_at: string;
  reviewed_at: string | null;
}

export interface ClassificationUpdate {
  suggested_course_id?: number | null;
  suggested_topic?: string | null;
  suggested_document_type?: string | null;
  suggested_filename?: string | null;
}

export interface ClassificationAccept {
  course_id?: number | null;
  topic?: string | null;
  document_type?: string | null;
  filename?: string | null;
  apply_to_file?: boolean;
}
