from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SemesterCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    academic_year: str = Field(min_length=1, max_length=20)
    term: str = Field(min_length=1, max_length=20)
    is_active: bool = False

    @field_validator("name", "academic_year", "term")
    @classmethod
    def strip_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Kolom ini tidak boleh kosong.")
        return stripped


class SemesterUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    academic_year: str | None = Field(default=None, min_length=1, max_length=20)
    term: str | None = Field(default=None, min_length=1, max_length=20)
    is_active: bool | None = None

    @field_validator("name", "academic_year", "term")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Kolom ini tidak boleh kosong.")
        return stripped


class SemesterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    academic_year: str
    term: str
    is_active: bool
    created_at: datetime
    updated_at: datetime
    course_count: int = 0
