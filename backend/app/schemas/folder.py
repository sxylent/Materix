from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class FolderCreate(BaseModel):
    course_id: int
    parent_folder_id: int | None = None
    folder_name: str = Field(min_length=1, max_length=120)

    @field_validator("folder_name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Nama folder tidak boleh kosong.")
        return stripped


class FolderUpdate(BaseModel):
    folder_name: str | None = Field(default=None, min_length=1, max_length=120)
    parent_folder_id: int | None = None

    @field_validator("folder_name")
    @classmethod
    def strip_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Nama folder tidak boleh kosong.")
        return stripped


class FolderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    parent_folder_id: int | None
    folder_name: str
    file_count: int = 0
    created_at: datetime
    updated_at: datetime
