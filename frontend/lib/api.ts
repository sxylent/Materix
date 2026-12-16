import type { ApiErrorEnvelope } from "@/types/api";
import type { Assignment, AssignmentList, AssignmentCreate, AssignmentUpdate, AssignmentDetail } from "@/types/assignment";
import type { Course, CourseList } from "@/types/course";
import type { FileItem, FileList } from "@/types/file";
import type { ClassificationAccept, ClassificationList, ClassificationResponse, ClassificationUpdate } from "@/types/classification";

// Production builds default to the relative proxy (/api -> Next.js rewrite -> FastAPI).
// Development defaults to the local backend so `npm run dev` works without extra setup.
const DEFAULT_API_BASE =
  process.env.NODE_ENV === "production" ? "/api" : "http://localhost:8000";

const rawApiBase = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_BASE;

// Detect if we're using a relative URL (for production behind proxy) or absolute URL (for local dev)
export const API_BASE_URL = rawApiBase.startsWith("/") ? "" : rawApiBase;
export const IS_RELATIVE_API = rawApiBase.startsWith("/");

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const isFormData =
    typeof FormData !== "undefined" && init.body instanceof FormData;

  if (init.body !== undefined && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // When using relative API (production), path already includes /api/
  // When using absolute API (local dev), prepend API_BASE_URL
  const url = IS_RELATIVE_API ? path : `${API_BASE_URL}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "network_error",
      "Tidak dapat terhubung ke server. Pastikan backend berjalan.",
    );
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: ApiErrorEnvelope | null = null;
  try {
    body = (await response.json()) as ApiErrorEnvelope;
  } catch {
    body = null;
  }

  return new ApiError(
    response.status,
    body?.error?.code ?? "request_failed",
    body?.error?.message ?? "Permintaan gagal diproses.",
    body?.error?.details,
  );
}

export async function apiDownload(path: string): Promise<Blob> {
  // When using relative API (production), path already includes /api/
  // When using absolute API (local dev), prepend API_BASE_URL
  const url = IS_RELATIVE_API ? path : `${API_BASE_URL}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "network_error",
      "Tidak dapat terhubung ke server. Pastikan backend berjalan.",
    );
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  return response.blob();
}

// Assignments API
export const assignmentsApi = {
  list: (params?: { course_id?: number; status?: string; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.course_id) searchParams.set("course_id", String(params.course_id));
    if (params?.status) searchParams.set("status", params.status);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));
    return apiFetch<AssignmentList>(`/api/assignments?${searchParams.toString()}`);
  },

  get: (id: number) => apiFetch<Assignment>(`/api/assignments/${id}`),

  getDetail: (id: number) => apiFetch<AssignmentDetail>(`/api/assignments/${id}`),

  overdue: (params?: { course_id?: number; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.course_id) searchParams.set("course_id", String(params.course_id));
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));
    return apiFetch<AssignmentList>(`/api/assignments/overdue?${searchParams.toString()}`);
  },

  upcoming: (params?: { course_id?: number; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.course_id) searchParams.set("course_id", String(params.course_id));
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));
    return apiFetch<AssignmentList>(`/api/assignments/upcoming?${searchParams.toString()}`);
  },

  create: (data: AssignmentCreate) =>
    apiFetch<Assignment>("/api/assignments", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: AssignmentUpdate) =>
    apiFetch<Assignment>(`/api/assignments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    apiFetch<void>(`/api/assignments/${id}`, {
      method: "DELETE",
    }),

  attachFile: (assignmentId: number, fileId: number) =>
    apiFetch<{ assignment_id: number; file_id: number }>(`/api/assignments/${assignmentId}/files`, {
      method: "POST",
      body: JSON.stringify({ file_id: fileId }),
    }),

  detachFile: (assignmentId: number, fileId: number) =>
    apiFetch<void>(`/api/assignments/${assignmentId}/files/${fileId}`, {
      method: "DELETE",
    }),
};

// Courses API
export const coursesApi = {
  list: (params?: { semester_id?: number; q?: string; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.semester_id) searchParams.set("semester_id", String(params.semester_id));
    if (params?.q) searchParams.set("q", params.q);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));
    return apiFetch<CourseList>(`/api/courses?${searchParams.toString()}`);
  },

  get: (id: number) => apiFetch<Course>(`/api/courses/${id}`),

  create: (data: { semester_id: number; course_name: string; course_code?: string; description?: string; color?: string }) =>
    apiFetch<Course>("/api/courses", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: { semester_id?: number; course_name?: string; course_code?: string; description?: string; color?: string }) =>
    apiFetch<Course>(`/api/courses/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    apiFetch<void>(`/api/courses/${id}`, {
      method: "DELETE",
    }),
};

// Classification API
export const classificationApi = {
  pending: (params?: { course_id?: number; page?: number; page_size?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.course_id) searchParams.set("course_id", String(params.course_id));
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));
    const query = searchParams.toString();
    return apiFetch<ClassificationList>(
      `/api/classification/pending${query ? `?${query}` : ""}`,
    );
  },
  get: (id: number) => apiFetch<ClassificationResponse>(`/api/classification/${id}`),
  accept: (id: number, payload: ClassificationAccept = {}) =>
    apiFetch<ClassificationResponse>(`/api/classification/${id}/accept`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  reject: (id: number) =>
    apiFetch<void>(`/api/classification/${id}/reject`, { method: "POST" }),
  update: (id: number, payload: ClassificationUpdate) =>
    apiFetch<ClassificationResponse>(`/api/classification/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

// Files API
export const filesApi = {
  list: (params?: { course_id?: number; folder_id?: number; q?: string; page?: number; page_size?: number; sort?: string; order?: string; unorganized?: boolean; type?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.course_id) searchParams.set("course_id", String(params.course_id));
    if (params?.folder_id) searchParams.set("folder_id", String(params.folder_id));
    if (params?.q) searchParams.set("q", params.q);
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.page_size) searchParams.set("page_size", String(params.page_size));
    if (params?.sort) searchParams.set("sort", params.sort);
    if (params?.order) searchParams.set("order", params.order);
    if (params?.unorganized) searchParams.set("unorganized", "true");
    if (params?.type) searchParams.set("type", params.type);
    return apiFetch<FileList>(`/api/files?${searchParams.toString()}`);
  },

  get: (id: number) => apiFetch<FileItem>(`/api/files/${id}`),

  bulkDelete: (fileIds: number[]) => apiFetch<{ deleted_count: number; ids: number[] }>(`/api/files/bulk-delete`, {
    method: "POST",
    body: JSON.stringify({ file_ids: fileIds }),
  }),
};
