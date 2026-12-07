export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  database: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorEnvelope {
  error: ApiErrorBody;
}
