from __future__ import annotations

from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Assignment,
    ClassificationResult,
    Course,
    File,
    Folder,
    Semester,
)
from app.schemas.dashboard import DashboardResponse, DashboardStats
from app.services import assignment_service, course_service, file_service


def get_dashboard(db: Session, user_id: int) -> DashboardResponse:
    file_filters = (File.user_id == user_id,)

    total_files = int(
        db.scalar(select(func.count(File.id)).where(*file_filters)) or 0
    )
    storage_bytes = int(
        db.scalar(
            select(func.coalesce(func.sum(File.file_size), 0)).where(*file_filters)
        )
        or 0
    )
    unorganized_files = int(
        db.scalar(
            select(func.count(File.id)).where(
                *file_filters, File.course_id.is_(None)
            )
        )
        or 0
    )
    total_courses = int(
        db.scalar(
            select(func.count(Course.id)).where(Course.user_id == user_id)
        )
        or 0
    )
    total_semesters = int(
        db.scalar(
            select(func.count(Semester.id)).where(Semester.user_id == user_id)
        )
        or 0
    )
    total_folders = int(
        db.scalar(
            select(func.count(Folder.id)).where(Folder.user_id == user_id)
        )
        or 0
    )
    pending_classifications = int(
        db.scalar(
            select(func.count(func.distinct(ClassificationResult.file_id)))
            .join(File, File.id == ClassificationResult.file_id)
            .where(
                File.user_id == user_id,
                ClassificationResult.status.in_(("pending", "edited")),
            )
        )
        or 0
    )

    now = datetime.now()
    assignment_filters = (
        Assignment.user_id == user_id,
        Assignment.status != "completed",
    )
    overdue_assignments = int(
        db.scalar(
            select(func.count(Assignment.id)).where(
                *assignment_filters, Assignment.due_date < now
            )
        )
        or 0
    )
    upcoming_assignments = int(
        db.scalar(
            select(func.count(Assignment.id)).where(
                *assignment_filters, Assignment.due_date >= now
            )
        )
        or 0
    )

    active_semester = db.scalar(
        select(Semester).where(
            Semester.user_id == user_id, Semester.is_active.is_(True)
        )
    )

    recent_files = db.scalars(
        select(File)
        .where(*file_filters)
        .order_by(File.uploaded_at.desc(), File.id.desc())
        .limit(5)
        .options(selectinload(File.course))
    ).all()

    upcoming = assignment_service.get_upcoming_assignments(
        db, user_id, page_size=5
    )
    overdue = assignment_service.get_overdue_assignments(
        db, user_id, page_size=5
    )
    courses = course_service.list_courses(db, user_id, page_size=100)

    return DashboardResponse(
        stats=DashboardStats(
            total_files=total_files,
            total_courses=total_courses,
            total_semesters=total_semesters,
            total_folders=total_folders,
            storage_bytes=storage_bytes,
            unorganized_files=unorganized_files,
            pending_classifications=pending_classifications,
            overdue_assignments=overdue_assignments,
            upcoming_assignments=upcoming_assignments,
            active_semester_name=(
                active_semester.name if active_semester is not None else None
            ),
        ),
        recent_files=[file_service._to_response(file) for file in recent_files],
        upcoming_assignments=upcoming.items,
        overdue_assignments=overdue.items,
        courses=courses.items,
    )
