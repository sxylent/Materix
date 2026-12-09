from __future__ import annotations

from pydantic import BaseModel

from app.schemas.assignment import AssignmentResponse
from app.schemas.course import CourseResponse
from app.schemas.file import FileResponse


class DashboardStats(BaseModel):
    total_files: int
    total_courses: int
    total_semesters: int
    total_folders: int
    storage_bytes: int
    unorganized_files: int
    pending_classifications: int
    overdue_assignments: int
    upcoming_assignments: int
    active_semester_name: str | None = None


class DashboardResponse(BaseModel):
    stats: DashboardStats
    recent_files: list[FileResponse]
    upcoming_assignments: list[AssignmentResponse]
    overdue_assignments: list[AssignmentResponse]
    courses: list[CourseResponse]
