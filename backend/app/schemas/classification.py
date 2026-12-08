from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ClassificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    file_id: int
    original_filename: str
    display_filename: str
    suggested_course_id: int | None
    suggested_course_name: str | None = None
    suggested_topic: str | None
    suggested_document_type: str | None
    suggested_filename: str | None
    classification_method: str
    score: float | None
    confidence_label: str | None
    explanation: dict[str, Any] | None
    status: str
    created_at: datetime
    reviewed_at: datetime | None


class ClassificationListResponse(BaseModel):
    items: list[ClassificationResponse]
    total: int


class ClassificationUpdate(BaseModel):
    suggested_course_id: int | None = None
    suggested_topic: str | None = Field(default=None, max_length=160)
    suggested_document_type: str | None = Field(default=None, max_length=40)
    suggested_filename: str | None = Field(default=None, max_length=255)


class ClassificationAccept(BaseModel):
    course_id: int | None = None
    topic: str | None = Field(default=None, max_length=160)
    document_type: str | None = Field(default=None, max_length=40)
    filename: str | None = Field(default=None, max_length=255)
    apply_to_file: bool = True
