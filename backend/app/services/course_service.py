from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Course, Semester
from app.schemas.course import (
    CourseCreate,
    CourseListResponse,
    CourseResponse,
    CourseUpdate,
)


def _to_response(course: Course) -> CourseResponse:
    return CourseResponse.model_validate(course).model_copy(
        update={
            "semester_name": course.semester.name,
            "file_count": 0,
            "storage_bytes": 0,
        }
    )


def _owned_semester(db: Session, user_id: int, semester_id: int) -> Semester:
    semester = db.scalar(
        select(Semester).where(
            Semester.id == semester_id, Semester.user_id == user_id
        )
    )
    if semester is None:
        raise AppError(404, "semester_not_found", "Semester tidak ditemukan.")
    return semester


def get_course(db: Session, user_id: int, course_id: int) -> Course:
    course = db.scalar(
        select(Course).where(Course.id == course_id, Course.user_id == user_id)
    )
    if course is None:
        raise AppError(404, "course_not_found", "Mata kuliah tidak ditemukan.")
    return course


def _ensure_unique_code(
    db: Session, user_id: int, code: str, exclude_id: int | None = None
) -> None:
    query = select(Course).where(
        Course.user_id == user_id, func.lower(Course.course_code) == code.lower()
    )
    if exclude_id is not None:
        query = query.where(Course.id != exclude_id)
    if db.scalar(query) is not None:
        raise AppError(
            409,
            "course_code_taken",
            "Kode mata kuliah sudah dipakai. Gunakan kode lain.",
        )


def list_courses(
    db: Session,
    user_id: int,
    semester_id: int | None = None,
    q: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> CourseListResponse:
    filters = [Course.user_id == user_id]
    if semester_id is not None:
        filters.append(Course.semester_id == semester_id)
    if q:
        pattern = f"%{q.strip().lower()}%"
        filters.append(
            or_(
                func.lower(Course.course_name).like(pattern),
                func.lower(Course.course_code).like(pattern),
            )
        )

    total = (
        db.scalar(select(func.count()).select_from(Course).where(*filters)) or 0
    )
    courses = db.scalars(
        select(Course)
        .where(*filters)
        .order_by(Course.course_name.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return CourseListResponse(
        items=[_to_response(course) for course in courses],
        total=total,
        page=page,
        page_size=page_size,
    )


def create_course(
    db: Session, user_id: int, payload: CourseCreate
) -> CourseResponse:
    _owned_semester(db, user_id, payload.semester_id)
    _ensure_unique_code(db, user_id, payload.course_code)

    course = Course(user_id=user_id, **payload.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    return _to_response(course)


def update_course(
    db: Session, user_id: int, course_id: int, payload: CourseUpdate
) -> CourseResponse:
    course = get_course(db, user_id, course_id)
    changes = payload.model_dump(exclude_unset=True)

    if "semester_id" in changes and changes["semester_id"] is not None:
        _owned_semester(db, user_id, changes["semester_id"])
    if "course_code" in changes and changes["course_code"] is not None:
        _ensure_unique_code(
            db, user_id, changes["course_code"], exclude_id=course.id
        )

    for field, value in changes.items():
        if field == "description" and value is None:
            setattr(course, field, None)
        elif value is not None:
            setattr(course, field, value)

    db.commit()
    db.refresh(course)
    return _to_response(course)


def delete_course(db: Session, user_id: int, course_id: int) -> None:
    course = get_course(db, user_id, course_id)
    db.delete(course)
    db.commit()
