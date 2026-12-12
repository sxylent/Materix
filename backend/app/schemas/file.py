from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class FileUpdate(BaseModel):
    display_filename: str | None = Field(default=None, min_length=1, max_length=255)
    course_id: int | None = None
    folder_id: int | None = None
    document_type: str | None = Field(default=None, max_length=40)

    @field_validator("display_filename")
    @classmethod
    def strip_filename(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Nama berkas tidak boleh kosong.")
        return stripped


class FileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int | None
    course_name: str | None = None
    folder_id: int | None
    folder_name: str | None = None
    original_filename: str
    display_filename: str
    extension: str
    mime_type: str
    file_size: int
    sha256_hash: str
    document_type: str | None
    status: str
    extraction_status: str | None = None
    extraction_page_count: int | None = None
    extraction_error: str | None = None
    uploaded_at: datetime
    updated_at: datetime


class ExtractionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    file_id: int
    extracted_text: str
    extraction_status: str
    page_count: int | None = None
    extraction_error: str | None = None
    processed_at: datetime | None = None


class FileListResponse(BaseModel):
    items: list[FileResponse]
    total: int
    page: int
    page_size: int


class UploadResult(BaseModel):
    status: Literal["uploaded", "duplicate", "rejected"]
    original_filename: str
    file: FileResponse | None = None
    duplicate_of: int | None = None
    error: str | None = None


class BulkDeleteRequest(BaseModel):
    file_ids: list[int]


class UploadResponse(BaseModel):
    results: list[UploadResult]
