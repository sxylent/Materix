from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class AssignmentBase(BaseModel):
    course_id: int
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    due_date: datetime
    priority: str = Field(default="medium", pattern="^(low|medium|high)$")
    status: str = Field(default="not_started", pattern="^(not_started|in_progress|completed)$")


class AssignmentCreate(AssignmentBase):
    pass


class AssignmentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    priority: Optional[str] = Field(default=None, pattern="^(low|medium|high)$")
    status: Optional[str] = Field(default=None, pattern="^(not_started|in_progress|completed)$")


class AssignmentFileLink(BaseModel):
    file_id: int


class AssignmentFileAttachResponse(BaseModel):
    assignment_id: int
    file_id: int


class AssignmentResponse(AssignmentBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime
    is_overdue: bool
    course_name: Optional[str] = None
    course_code: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class AssignmentDetailResponse(AssignmentResponse):
    files: list["FileResponse"] = []


class AssignmentListResponse(BaseModel):
    items: list[AssignmentResponse]
    total: int
    page: int
    page_size: int


from app.schemas.file import FileResponse

AssignmentDetailResponse.model_rebuild()