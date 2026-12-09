from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import AppError
from app.models import Assignment, AssignmentFile, Course, File
from app.schemas.assignment import (
    AssignmentCreate,
    AssignmentFileAttachResponse,
    AssignmentFileLink,
    AssignmentListResponse,
    AssignmentResponse,
    AssignmentUpdate,
)

if TYPE_CHECKING:
    from app.models.user import User


def get_assignment(db: Session, user_id: int, assignment_id: int) -> Assignment:
    assignment = db.scalar(
        select(Assignment).where(
            Assignment.id == assignment_id, Assignment.user_id == user_id
        )
    )
    if assignment is None:
        raise AppError(404, "assignment_not_found", "Tugas tidak ditemukan.")
    return assignment


def get_assignment_detail(db: Session, user_id: int, assignment_id: int) -> Assignment:
    assignment = db.scalar(
        select(Assignment)
        .where(Assignment.id == assignment_id, Assignment.user_id == user_id)
        .options(selectinload(Assignment.files))
    )
    if assignment is None:
        raise AppError(404, "assignment_not_found", "Tugas tidak ditemukan.")
    return assignment


def list_assignments(
    db: Session,
    user_id: int,
    course_id: int | None = None,
    status: str | None = None,
    sort: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> AssignmentListResponse:
    filters = [Assignment.user_id == user_id]
    if course_id is not None:
        filters.append(Assignment.course_id == course_id)
    if status is not None:
        filters.append(Assignment.status == status)

    total = (
        db.scalar(select(func.count()).select_from(Assignment).where(*filters)) or 0
    )

    sort_column = {
        "due_date": Assignment.due_date,
        "title": Assignment.title,
        "priority": Assignment.priority,
        "status": Assignment.status,
        "created_at": Assignment.created_at,
    }.get(sort, Assignment.due_date)

    ordering = sort_column.desc() if order.lower() == "desc" else sort_column.asc()
    assignments = db.scalars(
        select(Assignment)
        .where(*filters)
        .order_by(ordering, Assignment.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return AssignmentListResponse(
        items=[_to_response(a) for a in assignments],
        total=total,
        page=page,
        page_size=page_size,
    )


def create_assignment(
    db: Session, user_id: int, payload: AssignmentCreate
) -> AssignmentResponse:
    course = db.get(Course, payload.course_id)
    if course is None or course.user_id != user_id:
        raise AppError(404, "course_not_found", "Mata kuliah tidak ditemukan.")

    assignment = Assignment(
        user_id=user_id,
        course_id=payload.course_id,
        title=payload.title,
        description=payload.description,
        due_date=payload.due_date,
        priority=payload.priority,
        status=payload.status,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return _to_response(assignment)


def update_assignment(
    db: Session, user_id: int, assignment_id: int, payload: AssignmentUpdate
) -> AssignmentResponse:
    assignment = get_assignment(db, user_id, assignment_id)
    changes = payload.model_dump(exclude_unset=True)

    for key, value in changes.items():
        setattr(assignment, key, value)

    db.commit()
    db.refresh(assignment)
    return _to_response(assignment)


def delete_assignment(db: Session, user_id: int, assignment_id: int) -> None:
    assignment = get_assignment(db, user_id, assignment_id)
    db.delete(assignment)
    db.commit()


def attach_file(
    db: Session, user_id: int, assignment_id: int, payload: AssignmentFileLink
) -> AssignmentFileAttachResponse:
    assignment = get_assignment(db, user_id, assignment_id)
    file = db.get(File, payload.file_id)
    if file is None or file.user_id != user_id:
        raise AppError(404, "file_not_found", "Berkas tidak ditemukan.")
    if file.course_id != assignment.course_id:
        raise AppError(
            400,
            "course_mismatch",
            "Berkas harus berada pada mata kuliah yang sama dengan tugas.",
        )

    # Check if already attached
    existing = db.scalar(
        select(AssignmentFile).where(
            AssignmentFile.assignment_id == assignment_id,
            AssignmentFile.file_id == payload.file_id,
        )
    )
    if existing is None:
        db.add(
            AssignmentFile(assignment_id=assignment_id, file_id=payload.file_id)
        )
        db.commit()
        db.refresh(assignment)

    return AssignmentFileAttachResponse(assignment_id=assignment_id, file_id=payload.file_id)


def detach_file(db: Session, user_id: int, assignment_id: int, file_id: int) -> None:
    assignment = get_assignment(db, user_id, assignment_id)
    link = db.scalar(
        select(AssignmentFile).where(
            AssignmentFile.assignment_id == assignment_id,
            AssignmentFile.file_id == file_id,
        )
    )
    if link is None:
        raise AppError(404, "file_not_attached", "Berkas tidak terpasang pada tugas ini.")
    db.delete(link)
    db.commit()


def get_overdue_assignments(
    db: Session,
    user_id: int,
    course_id: int | None = None,
    page: int = 1,
    page_size: int = 20,
) -> AssignmentListResponse:
    now = datetime.now()
    filters = [
        Assignment.user_id == user_id,
        Assignment.due_date < now,
        Assignment.status != "completed",
    ]
    if course_id is not None:
        filters.append(Assignment.course_id == course_id)
    total = (
        db.scalar(select(func.count()).select_from(Assignment).where(*filters)) or 0
    )
    assignments = db.scalars(
        select(Assignment)
        .where(*filters)
        .order_by(Assignment.due_date.asc(), Assignment.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return AssignmentListResponse(
        items=[_to_response(a) for a in assignments],
        total=total,
        page=page,
        page_size=page_size,
    )


def get_upcoming_assignments(
    db: Session,
    user_id: int,
    course_id: int | None = None,
    page: int = 1,
    page_size: int = 20,
) -> AssignmentListResponse:
    now = datetime.now()
    filters = [
        Assignment.user_id == user_id,
        Assignment.due_date >= now,
        Assignment.status != "completed",
    ]
    if course_id is not None:
        filters.append(Assignment.course_id == course_id)
    total = (
        db.scalar(select(func.count()).select_from(Assignment).where(*filters)) or 0
    )
    assignments = db.scalars(
        select(Assignment)
        .where(*filters)
        .order_by(Assignment.due_date.asc(), Assignment.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return AssignmentListResponse(
        items=[_to_response(a) for a in assignments],
        total=total,
        page=page,
        page_size=page_size,
    )


def _to_response(assignment: Assignment) -> AssignmentResponse:
    return AssignmentResponse(
        id=assignment.id,
        user_id=assignment.user_id,
        course_id=assignment.course_id,
        title=assignment.title,
        description=assignment.description,
        due_date=assignment.due_date,
        priority=assignment.priority,
        status=assignment.status,
        created_at=assignment.created_at,
        updated_at=assignment.updated_at,
        is_overdue=assignment.is_overdue,
        course_name=assignment.course.course_name if assignment.course else None,
        course_code=assignment.course.course_code if assignment.course else None,
    )