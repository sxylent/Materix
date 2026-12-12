from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CourseCreate(BaseModel):
    semester_id: int
    course_name: str = Field(min_length=1, max_length=160)
    course_code: str | None = Field(default=None, max_length=32)
    description: str | None = Field(default=None, max_length=2000)
    color: str = Field(default="#6366f1", pattern=r"^#[0-9a-fA-F]{6}$")

    @field_validator("course_name")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Kolom ini tidak boleh kosong.")
        return stripped

    @field_validator("course_code")
    @classmethod
    def strip_optional_code(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("description")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class CourseUpdate(BaseModel):
    semester_id: int | None = None
    course_name: str | None = Field(default=None, min_length=1, max_length=160)
    course_code: str | None = Field(default=None, min_length=1, max_length=32)
    description: str | None = Field(default=None, max_length=2000)
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")

    @field_validator("course_name", "course_code")
    @classmethod
    def strip_optional_required_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Kolom ini tidak boleh kosong.")
        return stripped

    @field_validator("description")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    semester_id: int
    semester_name: str
    course_name: str
    course_code: str
    description: str | None
    color: str
    file_count: int = 0
    storage_bytes: int = 0
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    items: list[CourseResponse]
    total: int
    page: int
    page_size: int
