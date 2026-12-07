"use client";

import { useSearchParams } from "next/navigation";

import { UploadDropzone } from "@/components/upload/upload-dropzone";

function toId(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export function UploadsContent() {
  const searchParams = useSearchParams();
  const courseId = toId(searchParams.get("course_id"));
  const folderId = toId(searchParams.get("folder_id"));

  return (
    <UploadDropzone defaultCourseId={courseId} defaultFolderId={folderId} />
  );
}
