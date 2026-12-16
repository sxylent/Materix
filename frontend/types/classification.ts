export type ConfidenceLabel = "clear" | "ambiguous" | "uncertain";

export type ClassificationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "edited"
  | "superseded";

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

/** Mirrors `ClassificationResponse` on the backend. */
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

/** Alias kept for callers that use the API response name. */
export type ClassificationResponse = ClassificationResult;

/** Mirrors `ClassificationListResponse` on the backend. */
export interface ClassificationList {
  items: ClassificationResult[];
  total: number;
}

/** Mirrors `ClassificationAccept` on the backend. */
export interface ClassificationAccept {
  course_id?: number | null;
  topic?: string | null;
  document_type?: string | null;
  filename?: string | null;
  apply_to_file?: boolean;
}

/** Mirrors `ClassificationUpdate` on the backend. */
export interface ClassificationUpdate {
  suggested_course_id?: number | null;
  suggested_topic?: string | null;
  suggested_document_type?: string | null;
  suggested_filename?: string | null;
}
